import { useState, useRef, useCallback } from 'react';
// FIX: Removed 'LiveSession' as it is not an exported member of '@google/genai'.
import { GoogleGenAI, LiveServerMessage, Modality, Type, FunctionDeclaration } from "@google/genai";
import { Message, ConnectionState } from '../types';
import { encode, decode, decodeAudioData } from '../utils/audio';
import SYSTEM_INSTRUCTION from '../systemInstruction';

// --- Gemini API Configuration ---
const MODEL_NAME = 'gemini-2.5-flash-native-audio-preview-09-2025';

// --- Function Declarations for Gemini ---
const functionDeclarations: FunctionDeclaration[] = [
    {
        name: 'takeOrder',
        description: 'Records a food and drink order for a table. Use it when the user explicitly says they',
        parameters: {
            type: Type.OBJECT,
            properties: {
                items: {
                    type: Type.ARRAY,
                    description: 'A list of food or drink items to order.',
                    items: { type: Type.STRING }
                },
                specialRequests: {
                    type: Type.STRING,
                    description: 'Any special requests or modifications for the order.'
                },
            },
            required: ['items'],
        },
    },
    {
        name: 'makeReservation',
        description: 'Makes a reservation for a customer.',
        parameters: {
            type: Type.OBJECT,
            properties: {
                name: { type: Type.STRING, description: 'The name of the person making the reservation.' },
                partySize: { type: Type.INTEGER, description: 'The number of people in the party.' },
                dateTime: { type: Type.STRING, description: 'The date and time of the reservation in ISO 8601 format.' },
            },
            required: ['name', 'partySize', 'dateTime'],
        },
    },
    {
        name: 'logComplaint',
        description: 'Logs a complaint from a customer about their experience.',
        parameters: {
            type: Type.OBJECT,
            properties: {
                name: { type: Type.STRING, description: 'The name of the customer making the complaint.' },
                details: { type: Type.STRING, description: 'The full details of the complaint.' },
            },
            required: ['name', 'details'],
        },
    },
];

export const useRestaurantChat = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [connectionState, setConnectionState] = useState<ConnectionState>(ConnectionState.IDLE);

  // FIX: Changed LiveSession to `any` because it is not an exported type.
  const sessionPromiseRef = useRef<Promise<any> | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const scriptProcessorRef = useRef<ScriptProcessorNode | null>(null);
  const outputAudioContextRef = useRef<AudioContext | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const activeAudioSourcesRef = useRef(new Set<AudioBufferSourceNode>());
  
  const currentInputTranscriptionRef = useRef('');
  const currentOutputTranscriptionRef = useRef('');

  const stopSession = useCallback(() => {
    sessionPromiseRef.current?.then(session => session.close());
    sessionPromiseRef.current = null;

    mediaStreamRef.current?.getTracks().forEach((track) => track.stop());
    mediaStreamRef.current = null;

    if (scriptProcessorRef.current && audioContextRef.current) {
        scriptProcessorRef.current.disconnect();
        scriptProcessorRef.current = null;
    }
    
    // Stop any playing audio
    for (const source of activeAudioSourcesRef.current.values()) {
        source.stop();
    }
    activeAudioSourcesRef.current.clear();

    audioContextRef.current?.close().then(() => audioContextRef.current = null);
    outputAudioContextRef.current?.close().then(() => outputAudioContextRef.current = null);
    
    setConnectionState(ConnectionState.IDLE);
  }, []);

  const startSession = useCallback(async () => {
    // FIX: Read API key just-in-time to avoid issues with environment variable injection timing.
    const apiKey = process.env.API_KEY;
    if (!apiKey) {
        setMessages(prev => [...prev, {id: Date.now().toString(), role: 'system', text: "API Key is not configured. Please ensure it is set up correctly."}]);
        setConnectionState(ConnectionState.ERROR);
        return;
    }

    setConnectionState(ConnectionState.CONNECTING);
    setMessages([]);
    
    currentInputTranscriptionRef.current = '';
    currentOutputTranscriptionRef.current = '';

    // Check for microphone permission
    const micPermission = await navigator.permissions.query({ name: 'microphone' });
    if (micPermission.state === 'denied') {
        console.error('Microphone access denied.');
        return;
    }

    try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            noiseSuppression: true,
            echoCancellation: true,
          },
        });
        mediaStreamRef.current = stream;
        
        const ai = new GoogleGenAI({ apiKey: apiKey });

        sessionPromiseRef.current = ai.live.connect({
            model: MODEL_NAME,
            config: {
                responseModalities: [Modality.AUDIO],
                speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Achird' } } },
                systemInstruction: SYSTEM_INSTRUCTION,
                inputAudioTranscription: {},
                outputAudioTranscription: {},
                tools: [{ functionDeclarations }],
            },
            callbacks: {
                onopen: () => {
                    // FIX: Cast window to 'any' to allow 'webkitAudioContext' for cross-browser compatibility.
                    audioContextRef.current = new ((window as any).AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
                    // FIX: Cast window to 'any' to allow 'webkitAudioContext' for cross-browser compatibility.
                    outputAudioContextRef.current = new ((window as any).AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
                    
                    const source = audioContextRef.current.createMediaStreamSource(stream);
                    scriptProcessorRef.current = audioContextRef.current.createScriptProcessor(4096, 1, 1);
                    
                    scriptProcessorRef.current.onaudioprocess = (audioProcessingEvent) => {
                        const inputData = audioProcessingEvent.inputBuffer.getChannelData(0);
                        const l = inputData.length;
                        const int16 = new Int16Array(l);
                        for (let i = 0; i < l; i++) {
                            int16[i] = inputData[i] * 32768;
                        }
                        const pcmBlob = {
                            data: encode(new Uint8Array(int16.buffer)),
                            mimeType: 'audio/pcm;rate=16000',
                        };
                        sessionPromiseRef.current?.then((session) => {
                            session.sendRealtimeInput({ media: pcmBlob });
                        });
                    };
                    source.connect(scriptProcessorRef.current);
                    scriptProcessorRef.current.connect(audioContextRef.current.destination);
                    setConnectionState(ConnectionState.CONNECTED);
                },
                onmessage: async (message: LiveServerMessage) => {
                    handleServerMessage(message);
                },
                onerror: (e: ErrorEvent) => {
                    console.error('Session error:', e);
                    setMessages(prev => [...prev, {id: Date.now().toString(), role: 'system', text: `An error occurred: ${e.message}. Please try again.`}]);
                    setConnectionState(ConnectionState.ERROR);
                    stopSession();
                },
                onclose: () => {
                    stopSession();
                },
            },
        });

    } catch (error) {
        console.error('Failed to start session:', error);
        setMessages(prev => [...prev, {id: Date.now().toString(), role: 'system', text: "Could not start microphone. Please grant permission and try again."}]);
        setConnectionState(ConnectionState.ERROR);
    }
  }, [stopSession]);
  
  const handleServerMessage = async (message: LiveServerMessage) => {
    if (message.serverContent?.inputTranscription) {
      currentInputTranscriptionRef.current += message.serverContent.inputTranscription.text;
      setMessages(prev => {
        const last = prev[prev.length - 1];
        if (last?.role === 'user') {
          // FIX: Correctly update state immutably to prevent crashes.
          const updatedMessage = { ...last, text: currentInputTranscriptionRef.current };
          return [...prev.slice(0, -1), updatedMessage];
        }
        return [...prev, { id: Date.now().toString(), role: 'user', text: currentInputTranscriptionRef.current }];
      });
    }

    if (message.serverContent?.outputTranscription) {
      currentOutputTranscriptionRef.current += message.serverContent.outputTranscription.text;
       setMessages(prev => {
        const last = prev[prev.length - 1];
        if (last?.role === 'model') {
          // FIX: Correctly update state immutably to prevent crashes.
          const updatedMessage = { ...last, text: currentOutputTranscriptionRef.current };
          return [...prev.slice(0, -1), updatedMessage];
        }
        return [...prev, { id: Date.now().toString(), role: 'model', text: currentOutputTranscriptionRef.current }];
      });
    }

    if (message.serverContent?.interrupted) {
      for (const source of activeAudioSourcesRef.current.values()) {
        source.stop();
      }
      activeAudioSourcesRef.current.clear();
      nextStartTimeRef.current = 0;
    }
    
    if (message.serverContent?.turnComplete) {
      currentInputTranscriptionRef.current = '';
      currentOutputTranscriptionRef.current = '';
    }

    if (message.toolCall?.functionCalls) {
        for (const fc of message.toolCall.functionCalls) {
            let systemMessage = '';
            // Simulate DB operation
            if (fc.name === 'takeOrder') {
                // FIX: Type cast function call arguments to resolve `unknown` type error on `items`.
                const args = fc.args as { items: string[]; specialRequests?: string };
                systemMessage = `Order placed for: ${args.items.join(', ')}. Special requests: ${args.specialRequests || 'None'}`;
            } else if (fc.name === 'makeReservation') {
                // FIX: Type cast function call arguments to resolve `unknown` type error on `dateTime`.
                const args = fc.args as { name: string; partySize: number; dateTime: string };
                 systemMessage = `Reservation confirmed for ${args.name} (party of ${args.partySize}) at ${new Date(args.dateTime).toLocaleString()}.`;
            } else if (fc.name === 'logComplaint') {
                 const args = fc.args as { name: string; details: string };
                 systemMessage = `Complaint logged for ${args.name}. Details: ${args.details}`;
            }

            if (systemMessage) {
                setMessages(prev => [...prev, {id: fc.id, role: 'system', text: systemMessage}]);
            }

            sessionPromiseRef.current?.then((session) => {
                session.sendToolResponse({
                    functionResponses: { id: fc.id, name: fc.name, response: { result: "Action completed successfully." } }
                });
            });
        }
    }
    
    // FIX: Add optional chaining to `inlineData` to prevent a crash when a message part is not audio.
    const audioData = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
    if (audioData && outputAudioContextRef.current) {
        const outputContext = outputAudioContextRef.current;
        const decoded = decode(audioData);
        const audioBuffer = await decodeAudioData(decoded, outputContext, 24000, 1);
        
        nextStartTimeRef.current = Math.max(nextStartTimeRef.current, outputContext.currentTime);
        
        const source = outputContext.createBufferSource();
        source.buffer = audioBuffer;
        source.connect(outputContext.destination);
        
        source.addEventListener('ended', () => {
          activeAudioSourcesRef.current.delete(source);
        });

        source.start(nextStartTimeRef.current);
        activeAudioSourcesRef.current.add(source);
        nextStartTimeRef.current += audioBuffer.duration;
    }
  };

  // Check for microphone permissions and request if necessary
  async function requestMicrophoneAccess() {
    try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        // Microphone access granted
        stream.getTracks().forEach(track => track.stop()); // Stop the track as we don't need the stream
    } catch (error) {
        console.error('Microphone access denied:', error);
        setMessages(prev => [...prev, {id: Date.now().toString(), role: 'system', text: "Microphone access denied. Please check your browser settings."}]);
        setConnectionState(ConnectionState.ERROR);
    }
  }

  async function requestMicrophonePermission() {
    try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        // Permission granted
        return stream;
    } catch (error) {
        console.error('Microphone permission denied:', error);
        throw error;
    }
  }

  // Call the function to request microphone access
  requestMicrophoneAccess();

  return { messages, connectionState, startSession, stopSession };
};
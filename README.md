<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/temp/2

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`

## Microphone Permissions

### Mobile Browsers
Mobile browsers will prompt users for microphone access when attempting to use the microphone. However, the behavior may vary:
- **iOS Safari**: Asks for permission when accessing the microphone for the first time.
- **Android Chrome**: Similar behavior, but may require HTTPS.

### Caveats
- Ensure the page is served over HTTPS.
- Users must interact with the page (e.g., click a button) to trigger the permission prompt.

### Recommendations for Microphone Access
- Ensure user gesture (e.g., button click) before requesting access.
- Always serve your site over HTTPS.
- Use the Permissions API to check microphone access before requesting.
- Handle denials gracefully and inform the user.

### Code Snippet
```javascript
async function requestMicrophoneAccess() {
    const micPermission = await navigator.permissions.query({ name: 'microphone' });
    if (micPermission.state === 'granted') {
        // Access microphone
    } else if (micPermission.state === 'prompt') {
        // Request access
        await navigator.mediaDevices.getUserMedia({ audio: true });
    } else {
        console.error('Microphone access denied.');
    }
}
```


export interface Message {
  id: string;
  role: 'user' | 'model' | 'system';
  text: string;
}

export enum ConnectionState {
  IDLE = 'IDLE',
  CONNECTING = 'CONNECTING',
  CONNECTED = 'CONNECTED',
  ERROR = 'ERROR',
}

export interface Order {
  items: string[];
  specialRequests?: string;
}

export interface Reservation {
  name: string;
  partySize: number;
  dateTime: string;
}

export interface Complaint {
  name: string;
  details: string;
}

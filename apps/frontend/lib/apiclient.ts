// filepath: /home/sinosuke/Documents/oh/frontend/src/lib/apiclient.ts
import { Meeting, ScheduleMeetingRequest } from '@/types/meeting';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://10.125.156.91:4000';

export interface RegisterVCRequest {
  name: string;
}

export interface RegisterVCResponse {
  vc_id: string;
}

export class ApiClient {
  static async getActiveMeetings(): Promise<Meeting[]> {
    const response = await fetch(`${API_BASE_URL}/active-meetings`, {
      credentials: 'include'
    });
    if (!response.ok) {
      throw new Error('Failed to fetch meetings');
    }
    const data = await response.json();
    return data.map((meeting: any) => ({
      ...meeting,
      start: new Date(meeting.start),
      end: new Date(meeting.end)
    }));
  }

  static async scheduleMeeting(request: ScheduleMeetingRequest): Promise<Meeting> {
    const response = await fetch(`${API_BASE_URL}/schedule`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify(request),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to schedule meeting');
    }

    const data = await response.json();
    return {
      ...data,
      start: new Date(data.start),
      end: new Date(data.end)
    };
  }

  static async cancelMeeting(meetingId: string): Promise<void> {
    const response = await fetch(`${API_BASE_URL}/cancel`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify({ meetingId }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to cancel meeting');
    }
  }

  static async registerVC(request: RegisterVCRequest): Promise<RegisterVCResponse> {
    console.log('Calling registerVC with:', request); // Debug log
    
    const response = await fetch(`${API_BASE_URL}/register-vc`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify(request),
    });

    console.log('Response status:', response.status); // Debug log

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Registration failed:', response.status, errorText);
      
      try {
        const error = JSON.parse(errorText);
        throw new Error(error.error || 'Failed to register VC');
      } catch {
        throw new Error(`Registration failed: ${response.status} ${errorText}`);
      }
    }

    const result = await response.json();
    console.log('Registration successful:', result); // Debug log
    return result;
  }
}
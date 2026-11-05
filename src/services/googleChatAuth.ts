import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  signInWithPopup,
  GoogleAuthProvider,
  onAuthStateChanged,
  User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

export const CHAT_SCOPES = [
  'https://www.googleapis.com/auth/chat.spaces.readonly',
  'https://www.googleapis.com/auth/chat.messages.readonly',
  'https://www.googleapis.com/auth/chat.messages.create',
];

export const CONSOLE_CHAT_CONFIG_URL = `https://console.cloud.google.com/apis/api/chat.googleapis.com/hangouts-chat?project=${firebaseConfig.projectId}`;

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);

const provider = new GoogleAuthProvider();
CHAT_SCOPES.forEach((scope) => provider.addScope(scope));

let isSigningIn = false;
// Cache the access token in memory only (never localStorage or sessionStorage).
let cachedAccessToken: string | null = null;

export const initAuth = (
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: () => void
) => {
  return onAuthStateChanged(auth, async (user: User | null) => {
    if (user) {
      if (cachedAccessToken) {
        if (onAuthSuccess) onAuthSuccess(user, cachedAccessToken);
      } else if (!isSigningIn) {
        cachedAccessToken = null;
        if (onAuthFailure) onAuthFailure();
      }
    } else {
      cachedAccessToken = null;
      if (onAuthFailure) onAuthFailure();
    }
  });
};

export const googleSignIn = async (): Promise<{
  user: User;
  accessToken: string;
} | null> => {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Failed to obtain Google Chat access token.');
    }
    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } finally {
    isSigningIn = false;
  }
};

export const getAccessToken = async (): Promise<string | null> => {
  return cachedAccessToken;
};

export const logout = async () => {
  await auth.signOut();
  cachedAccessToken = null;
};

export interface ChatSpace {
  name: string;
  displayName?: string;
  spaceType?: string;
  type?: string;
}

export interface ChatMessage {
  name: string;
  text?: string;
  createTime?: string;
  sender?: {
    name?: string;
    displayName?: string;
    type?: string;
  };
}

export class ChatApiError extends Error {
  status: number;
  isAppNotConfigured: boolean;

  constructor(message: string, status: number, isAppNotConfigured = false) {
    super(message);
    this.status = status;
    this.isAppNotConfigured = isAppNotConfigured;
  }
}

async function parseChatResponse(res: Response) {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const apiMessage =
      data?.error?.message || `Google Chat API error (HTTP ${res.status})`;
    const isAppNotConfigured =
      res.status === 404 ||
      apiMessage.toLowerCase().includes('google chat app not found');
    throw new ChatApiError(apiMessage, res.status, isAppNotConfigured);
  }
  return data;
}

export async function fetchChatSpaces(accessToken: string): Promise<ChatSpace[]> {
  const res = await fetch('https://chat.googleapis.com/v1/spaces?pageSize=20', {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });
  const data = await parseChatResponse(res);
  return data.spaces || [];
}

export async function fetchSpaceMessages(
  accessToken: string,
  spaceName: string
): Promise<ChatMessage[]> {
  const res = await fetch(
    `https://chat.googleapis.com/v1/${spaceName}/messages?pageSize=25`,
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    }
  );
  const data = await parseChatResponse(res);
  return data.messages || [];
}

export async function sendSpaceMessage(
  accessToken: string,
  spaceName: string,
  text: string
): Promise<ChatMessage> {
  const res = await fetch(
    `https://chat.googleapis.com/v1/${spaceName}/messages`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ text }),
    }
  );
  return parseChatResponse(res);
}

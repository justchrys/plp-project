// src/lib/socialMediaIntegration.ts - CORRECTED VERSION

import { toast } from 'sonner';

// Configuration for all social media platforms
export const SOCIAL_CONFIG = {
  twitter: {
    clientId: import.meta.env.VITE_TWITTER_CLIENT_ID || '',
    clientSecret: import.meta.env.VITE_TWITTER_CLIENT_SECRET || '',
    redirectUri: typeof window !== 'undefined' ? `${window.location.origin}/auth/twitter/callback` : '',
    bearerToken: import.meta.env.VITE_TWITTER_BEARER_TOKEN || '',
  },
  tiktok: {
    clientKey: import.meta.env.VITE_TIKTOK_CLIENT_KEY || '',
    clientSecret: import.meta.env.VITE_TIKTOK_CLIENT_SECRET || '',
    redirectUri: typeof window !== 'undefined' ? `${window.location.origin}/auth/tiktok/callback` : '',
  },
  facebook: {
    appId: import.meta.env.VITE_FACEBOOK_APP_ID || '',
    version: 'v18.0',
    redirectUri: typeof window !== 'undefined' ? `${window.location.origin}/auth/facebook/callback` : '',
  },
  instagram: {
    clientId: import.meta.env.VITE_INSTAGRAM_CLIENT_ID || '',
    redirectUri: typeof window !== 'undefined' ? `${window.location.origin}/auth/instagram/callback` : '',
  },
  google: {
    clientId: import.meta.env.VITE_GOOGLE_CLIENT_ID || '',
    redirectUri: typeof window !== 'undefined' ? `${window.location.origin}/auth/google/callback` : '',
  },
  whatsapp: {
    businessAccountId: import.meta.env.VITE_WHATSAPP_BUSINESS_ACCOUNT_ID || '',
    accessToken: import.meta.env.VITE_WHATSAPP_ACCESS_TOKEN || '',
  },
};

// ===================== HELPER FUNCTIONS =====================

function generateCodeVerifier(): string {
  const array = new Uint8Array(32);
  crypto.getRandomValues(array);
  return btoa(String.fromCharCode(...array))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

function generateCodeChallenge(codeVerifier: string): string {
  const encoder = new TextEncoder();
  const data = encoder.encode(codeVerifier);
  return btoa(String.fromCharCode(...new Uint8Array(data)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

export const isTokenExpired = (expiresAt?: number): boolean => {
  if (!expiresAt) return true;
  return Date.now() >= expiresAt;
};

// ===================== TWITTER/X FUNCTIONS =====================

export const twitterLogin = () => {
  if (!SOCIAL_CONFIG.twitter.clientId) {
    toast.error('Twitter Client ID not configured');
    return;
  }

  const codeVerifier = generateCodeVerifier();
  sessionStorage.setItem('twitter_code_verifier', codeVerifier);

  const codeChallenge = generateCodeChallenge(codeVerifier);
  const state = Math.random().toString(36).substring(7);
  sessionStorage.setItem('twitter_state', state);

  const params = new URLSearchParams({
    response_type: 'code',
    client_id: SOCIAL_CONFIG.twitter.clientId,
    redirect_uri: SOCIAL_CONFIG.twitter.redirectUri,
    scope: 'tweet.read tweet.write tweet.moderate.write users.read follows.read follows.write offline.access',
    state: state,
    code_challenge: codeChallenge,
    code_challenge_method: 'S256',
  });

  window.location.href = `https://twitter.com/i/oauth2/authorize?${params}`;
};

export const postToTwitter = async (accessToken: string, text: string, mediaIds?: string[]) => {
  try {
    const payload: any = { text };

    if (mediaIds && mediaIds.length > 0) {
      payload.media = {
        media_ids: mediaIds,
      };
    }

    const response = await fetch('https://api.twitter.com/2/tweets', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || 'Failed to post tweet');
    }

    const data = await response.json();
    toast.success('Tweet posted successfully!');
    return data;
  } catch (error) {
    console.error('Error posting to Twitter:', error);
    toast.error('Failed to post tweet');
    throw error;
  }
};

export const getTwitterUserInfo = async (accessToken: string) => {
  try {
    const response = await fetch('https://api.twitter.com/2/users/me?user.fields=profile_image_url,created_at,username', {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    if (!response.ok) throw new Error('Failed to fetch user info');
    return await response.json();
  } catch (error) {
    console.error('Error fetching Twitter user info:', error);
    throw error;
  }
};

export const getTwitterTweets = async (accessToken: string, userId: string) => {
  try {
    const response = await fetch(
      `https://api.twitter.com/2/users/${userId}/tweets?max_results=10&tweet.fields=created_at,public_metrics`,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      }
    );

    if (!response.ok) throw new Error('Failed to fetch tweets');
    return await response.json();
  } catch (error) {
    console.error('Error fetching tweets:', error);
    throw error;
  }
};

export const refreshTwitterToken = async (refreshToken: string) => {
  try {
    const response = await fetch('https://api.twitter.com/2/oauth2/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        grant_type: 'refresh_token',
        refresh_token: refreshToken,
        client_id: SOCIAL_CONFIG.twitter.clientId,
      }),
    });

    if (!response.ok) throw new Error('Failed to refresh token');
    return await response.json();
  } catch (error) {
    console.error('Error refreshing Twitter token:', error);
    throw error;
  }
};

// ===================== TIKTOK FUNCTIONS =====================

export const tiktokLogin = () => {
  if (!SOCIAL_CONFIG.tiktok.clientKey) {
    toast.error('TikTok Client Key not configured');
    return;
  }

  const state = Math.random().toString(36).substring(7);
  sessionStorage.setItem('tiktok_state', state);

  const params = new URLSearchParams({
    client_key: SOCIAL_CONFIG.tiktok.clientKey,
    redirect_uri: SOCIAL_CONFIG.tiktok.redirectUri,
    scope: 'user.info.basic,video.list,video.upload',
    response_type: 'code',
    state: state,
  });

  window.location.href = `https://www.tiktok.com/v1/oauth/authorize?${params}`;
};

export const getTikTokUserInfo = async (accessToken: string) => {
  try {
    const response = await fetch('https://open.tiktokapis.com/v1/user/info/?fields=open_id,union_id,avatar_large,avatar_url,display_name,bio_description,profile_deep_link,is_verified', {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error?.message || 'Failed to fetch user info');
    }

    const data = await response.json();
    return data.data;
  } catch (error) {
    console.error('Error fetching TikTok user info:', error);
    toast.error('Failed to fetch TikTok user info');
    throw error;
  }
};

export const getTikTokVideos = async (accessToken: string) => {
  try {
    const response = await fetch('https://open.tiktokapis.com/v1/video/list/?fields=id,create_time,cover_image_url,share_url,view_count,like_count,comment_count,share_count', {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
    });

    if (!response.ok) throw new Error('Failed to fetch videos');

    const data = await response.json();
    return data.data?.videos || [];
  } catch (error) {
    console.error('Error fetching TikTok videos:', error);
    throw error;
  }
};

export const postToTikTok = async (
  accessToken: string,
  videoUrl: string,
  caption: string
) => {
  try {
    // First, create video post
    const response = await fetch('https://open.tiktokapis.com/v1/video/upload/init/', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({
        source_info: {
          source: 'FILE_UPLOAD',
          file_name: 'video.mp4',
        },
        post_info: {
          desc: caption,
          privacy_level: 'PUBLIC_TO_EVERYONE',
          duet_setting: 'ALLOW_ALL',
          comment_disabled: false,
          share_restricted: false,
        },
      }),
    });

    if (!response.ok) throw new Error('Failed to upload to TikTok');

    const data = await response.json();
    toast.success('TikTok video post initiated!');
    return data;
  } catch (error) {
    console.error('Error posting to TikTok:', error);
    toast.error('Failed to post to TikTok');
    throw error;
  }
};

// ===================== FACEBOOK FUNCTIONS =====================

export const initFacebookSDK = () => {
  if (typeof window === 'undefined' || !SOCIAL_CONFIG.facebook.appId) return;
  
  // Check if already initialized
  if ((window as any).FB) {
    (window as any).FB.init({
      appId: SOCIAL_CONFIG.facebook.appId,
      cookie: true,
      xfbml: true,
      version: SOCIAL_CONFIG.facebook.version
    });
    return;
  }

  // Load Facebook SDK
  (window as any).fbAsyncInit = function() {
    (window as any).FB.init({
      appId: SOCIAL_CONFIG.facebook.appId,
      cookie: true,
      xfbml: true,
      version: SOCIAL_CONFIG.facebook.version
    });
  };

  if (document.getElementById('facebook-jssdk')) return;

  const script = document.createElement('script');
  script.id = 'facebook-jssdk';
  script.src = `https://connect.facebook.net/en_US/sdk.js`;
  script.async = true;
  script.defer = true;
  document.body.appendChild(script);
};

export const facebookLogin = async () => {
  if (!SOCIAL_CONFIG.facebook.appId) {
    toast.error('Facebook App ID not configured');
    return;
  }

  return new Promise((resolve, reject) => {
    const FB = (window as any).FB;
    if (!FB) {
      reject(new Error('Facebook SDK not loaded'));
      return;
    }

    FB.login(
      (response: any) => {
        if (response.authResponse) {
          resolve({
            platform: 'facebook',
            accessToken: response.authResponse.accessToken,
            userId: response.authResponse.userID,
          });
        } else {
          reject(new Error('Facebook login failed'));
        }
      },
      { scope: 'public_profile,email,pages_manage_posts,pages_read_engagement' }
    );
  });
};

// ===================== INSTAGRAM FUNCTIONS =====================

export const instagramLogin = () => {
  if (!SOCIAL_CONFIG.instagram.clientId) {
    toast.error('Instagram Client ID not configured');
    return;
  }

  const params = new URLSearchParams({
    client_id: SOCIAL_CONFIG.instagram.clientId,
    redirect_uri: SOCIAL_CONFIG.instagram.redirectUri,
    scope: 'user_profile,user_media',
    response_type: 'code',
  });

  window.location.href = `https://api.instagram.com/oauth/authorize?${params}`;
};

// ===================== GOOGLE FUNCTIONS =====================

export const googleLogin = () => {
  if (!SOCIAL_CONFIG.google.clientId) {
    toast.error('Google Client ID not configured');
    return;
  }

  const params = new URLSearchParams({
    client_id: SOCIAL_CONFIG.google.clientId,
    redirect_uri: SOCIAL_CONFIG.google.redirectUri,
    response_type: 'code',
    scope: 'openid profile email https://www.googleapis.com/auth/userinfo.profile https://www.googleapis.com/auth/userinfo.email',
    access_type: 'offline',
    prompt: 'consent',
  });

  window.location.href = `https://accounts.google.com/o/oauth2/v2/auth?${params}`;
};

// ===================== WHATSAPP FUNCTIONS =====================

export const sendWhatsAppMessage = async (
  phoneNumber: string,
  message: string
) => {
  if (!SOCIAL_CONFIG.whatsapp.businessAccountId || !SOCIAL_CONFIG.whatsapp.accessToken) {
    toast.error('WhatsApp not configured');
    return;
  }

  try {
    // CORRECTED: Use the proper WhatsApp Business API endpoint
    const response = await fetch(
      `https://graph.facebook.com/v18.0/${SOCIAL_CONFIG.whatsapp.businessAccountId}/messages`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${SOCIAL_CONFIG.whatsapp.accessToken}`,
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          to: phoneNumber.replace(/\D/g, ''), // Remove non-digits
          type: 'text',
          text: { body: message },
        }),
      }
    );

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error?.message || 'Failed to send message');
    }

    toast.success('WhatsApp message sent!');
    return await response.json();
  } catch (error) {
    console.error('Error sending WhatsApp message:', error);
    toast.error('Failed to send WhatsApp message');
    throw error;
  }
};

// ===================== CALLBACK HANDLERS =====================

export const handleTwitterCallback = async (code: string, codeVerifier: string) => {
  try {
    const response = await fetch('https://api.twitter.com/2/oauth2/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Authorization: `Basic ${btoa(`${SOCIAL_CONFIG.twitter.clientId}:${SOCIAL_CONFIG.twitter.clientSecret}`)}`,
      },
      body: new URLSearchParams({
        code: code,
        grant_type: 'authorization_code',
        client_id: SOCIAL_CONFIG.twitter.clientId,
        redirect_uri: SOCIAL_CONFIG.twitter.redirectUri,
        code_verifier: codeVerifier,
      }).toString(),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Failed to get access token: ${error}`);
    }
    return await response.json();
  } catch (error) {
    console.error('Error handling Twitter callback:', error);
    throw error;
  }
};

export const handleTikTokCallback = async (code: string) => {
  try {
    const response = await fetch('https://open.tiktokapis.com/v1/oauth/token/', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        client_key: SOCIAL_CONFIG.tiktok.clientKey,
        client_secret: SOCIAL_CONFIG.tiktok.clientSecret,
        code: code,
        grant_type: 'authorization_code',
        redirect_uri: SOCIAL_CONFIG.tiktok.redirectUri,
      }).toString(),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Failed to get access token: ${error}`);
    }
    return await response.json();
  } catch (error) {
    console.error('Error handling TikTok callback:', error);
    throw error;
  }
};
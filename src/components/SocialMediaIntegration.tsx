// src/components/SocialMediaIntegration.tsx - DASHBOARD OPTIMIZED VERSION

import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import {
  twitterLogin,
  postToTwitter,
  getTwitterUserInfo,
  getTwitterTweets,
  tiktokLogin,
  getTikTokUserInfo,
  getTikTokVideos,
  postToTikTok,
  initFacebookSDK,
  facebookLogin,
  instagramLogin,
  sendWhatsAppMessage,
  handleTwitterCallback,
  handleTikTokCallback,
  isTokenExpired,
  refreshTwitterToken,
} from '@/lib/socialMediaIntegration';
import {
  Facebook,
  Instagram,
  Twitter,
  MessageCircle,
  Music2,
  LogOut,
  Send,
  Shield,
  AlertTriangle,
  CheckCircle,
  Scan,
} from 'lucide-react';
import { toast } from 'sonner';

interface SocialAccount {
  platform: string;
  accessToken: string;
  refreshToken?: string;
  userId?: string;
  userInfo?: any;
  expiresAt?: number;
}

export const SocialMediaIntegration: React.FC = () => {
  const [connectedAccounts, setConnectedAccounts] = useState<SocialAccount[]>([]);
  const [postContent, setPostContent] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'connect' | 'post' | 'analyze'>('connect');
  const [safetyScore, setSafetyScore] = useState<number | null>(null);
  const [toxicityLevel, setToxicityLevel] = useState<'low' | 'medium' | 'high' | null>(null);

  useEffect(() => {
    initFacebookSDK();
    loadConnectedAccounts();
    handleOAuthCallbacks();
  }, []);

  const loadConnectedAccounts = () => {
    const saved = localStorage.getItem('socialAccounts');
    if (saved) {
      setConnectedAccounts(JSON.parse(saved));
    }
  };

  const saveAccounts = (accounts: SocialAccount[]) => {
    localStorage.setItem('socialAccounts', JSON.stringify(accounts));
    setConnectedAccounts(accounts);
  };

  const analyzeContentSafety = (content: string) => {
    // Simple content analysis - in real app, integrate with your AI scanner
    const harmfulWords = ['hate', 'violence', 'attack', 'harm', 'dangerous'];
    const foundHarmful = harmfulWords.some(word => 
      content.toLowerCase().includes(word)
    );
    
    const score = foundHarmful ? 30 : 85;
    const level = foundHarmful ? 'medium' : 'low';
    
    setSafetyScore(score);
    setToxicityLevel(level);
    
    return { score, level };
  };

  const handleContentChange = (content: string) => {
    setPostContent(content);
    if (content.length > 10) {
      analyzeContentSafety(content);
    } else {
      setSafetyScore(null);
      setToxicityLevel(null);
    }
  };

  const handleTokenExpiration = async (account: SocialAccount) => {
    if (account.expiresAt && isTokenExpired(account.expiresAt)) {
      if (account.platform === 'twitter' && account.refreshToken) {
        try {
          const newTokenData = await refreshTwitterToken(account.refreshToken);
          const updatedAccount = {
            ...account,
            accessToken: newTokenData.access_token,
            refreshToken: newTokenData.refresh_token,
            expiresAt: Date.now() + newTokenData.expires_in * 1000,
          };
          
          const updatedAccounts = connectedAccounts.map(acc => 
            acc.platform === account.platform ? updatedAccount : acc
          );
          saveAccounts(updatedAccounts);
          return updatedAccount.accessToken;
        } catch (error) {
          toast.error(`${account.platform} session expired. Please reconnect.`);
          handleDisconnect(account.platform);
          throw error;
        }
      }
    }
    return account.accessToken;
  };

  const handleOAuthCallbacks = async () => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get('code');
    const state = params.get('state');
    const error = params.get('error');

    if (error) {
      toast.error(`Authorization failed: ${error}`);
      return;
    }

    if (code) {
      try {
        setLoading(true);
        const twitterState = sessionStorage.getItem('twitter_state');
        const tiktokState = sessionStorage.getItem('tiktok_state');

        if (state === twitterState) {
          const codeVerifier = sessionStorage.getItem('twitter_code_verifier');
          if (codeVerifier) {
            const tokenData = await handleTwitterCallback(code, codeVerifier);
            const userInfo = await getTwitterUserInfo(tokenData.access_token);

            const newAccount: SocialAccount = {
              platform: 'twitter',
              accessToken: tokenData.access_token,
              refreshToken: tokenData.refresh_token,
              userId: userInfo.data.id,
              userInfo: userInfo.data,
              expiresAt: Date.now() + tokenData.expires_in * 1000,
            };

            const updatedAccounts = connectedAccounts.filter(a => a.platform !== 'twitter');
            saveAccounts([...updatedAccounts, newAccount]);
            toast.success('Twitter connected securely!');
            sessionStorage.removeItem('twitter_code_verifier');
            sessionStorage.removeItem('twitter_state');
          }
        }

        if (state === tiktokState) {
          const tokenData = await handleTikTokCallback(code);
          const userInfo = await getTikTokUserInfo(tokenData.access_token);

          const newAccount: SocialAccount = {
            platform: 'tiktok',
            accessToken: tokenData.access_token,
            refreshToken: tokenData.refresh_token,
            userId: userInfo.open_id,
            userInfo: userInfo,
            expiresAt: Date.now() + tokenData.expires_in * 1000,
          };

          const updatedAccounts = connectedAccounts.filter(a => a.platform !== 'tiktok');
          saveAccounts([...updatedAccounts, newAccount]);
          toast.success('TikTok connected securely!');
          sessionStorage.removeItem('tiktok_state');
        }

        window.history.replaceState({}, document.title, window.location.pathname);
      } catch (error) {
        toast.error('Failed to complete secure authorization');
      } finally {
        setLoading(false);
      }
    }
  };

  const handlePostToTwitter = async () => {
    const analysis = analyzeContentSafety(postContent);
    if (analysis.level === 'high') {
      toast.error('Content too risky to post. Please revise your message.');
      return;
    }

    const twitterAccount = connectedAccounts.find(a => a.platform === 'twitter');
    if (!twitterAccount) {
      toast.error('Connect Twitter first');
      return;
    }

    try {
      setLoading(true);
      const validAccessToken = await handleTokenExpiration(twitterAccount);
      await postToTwitter(validAccessToken, postContent);
      setPostContent('');
      setSafetyScore(null);
      setToxicityLevel(null);
      toast.success('Secure tweet posted!');
    } catch (error) {
      toast.error('Failed to post securely');
    } finally {
      setLoading(false);
    }
  };

  const handleSendWhatsApp = async () => {
    const analysis = analyzeContentSafety(postContent);
    if (analysis.level === 'high') {
      toast.error('Message too risky to send. Please revise.');
      return;
    }

    if (!phoneNumber.trim() || !postContent.trim()) {
      toast.error('Enter phone number and message');
      return;
    }

    try {
      setLoading(true);
      await sendWhatsAppMessage(phoneNumber, postContent);
      setPostContent('');
      setPhoneNumber('');
      setSafetyScore(null);
      setToxicityLevel(null);
    } catch (error) {
      toast.error('Failed to send secure message');
    } finally {
      setLoading(false);
    }
  };

  const handleDisconnect = (platform: string) => {
    const updated = connectedAccounts.filter(a => a.platform !== platform);
    saveAccounts(updated);
    toast.success(`${platform} securely disconnected`);
  };

  const getSafetyColor = (level: string) => {
    switch (level) {
      case 'low': return 'text-green-600 bg-green-100';
      case 'medium': return 'text-yellow-600 bg-yellow-100';
      case 'high': return 'text-red-600 bg-red-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">Social Media Safety</h2>
        <p className="text-muted-foreground">Secure and analyze your social media activity</p>
      </div>

      {/* Safety Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Connected Accounts</CardTitle>
            <Shield className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{connectedAccounts.length}</div>
            <p className="text-xs text-muted-foreground">Secured platforms</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Safety Score</CardTitle>
            <CheckCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {safetyScore ? `${safetyScore}%` : '--'}
            </div>
            <p className="text-xs text-muted-foreground">Current content</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Risk Level</CardTitle>
            <AlertTriangle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {toxicityLevel ? (
                <Badge className={getSafetyColor(toxicityLevel)}>
                  {toxicityLevel.toUpperCase()}
                </Badge>
              ) : (
                '--'
              )}
            </div>
            <p className="text-xs text-muted-foreground">Content analysis</p>
          </CardContent>
        </Card>
      </div>

      {/* Tab Navigation */}
      <div className="flex gap-2 border-b">
        <Button
          variant={activeTab === 'connect' ? 'default' : 'ghost'}
          onClick={() => setActiveTab('connect')}
        >
          Connect Accounts
        </Button>
        <Button
          variant={activeTab === 'post' ? 'default' : 'ghost'}
          onClick={() => setActiveTab('post')}
          disabled={connectedAccounts.length === 0}
        >
          Secure Posting
        </Button>
        <Button
          variant={activeTab === 'analyze' ? 'default' : 'ghost'}
          onClick={() => setActiveTab('analyze')}
        >
          Content Analysis
        </Button>
      </div>

      {/* Connect Accounts Tab */}
      {activeTab === 'connect' && (
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5" />
                Secure Account Connections
              </CardTitle>
              <CardDescription>
                Connect your social media accounts with enhanced security
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Button
                  onClick={twitterLogin}
                  disabled={loading || connectedAccounts.some(a => a.platform === 'twitter')}
                  className="flex items-center gap-2 bg-black hover:bg-gray-800 h-12"
                >
                  <Twitter size={20} />
                  {connectedAccounts.some(a => a.platform === 'twitter') ? 'Secured' : 'Secure Twitter'}
                </Button>

                <Button
                  onClick={tiktokLogin}
                  disabled={loading || connectedAccounts.some(a => a.platform === 'tiktok')}
                  className="flex items-center gap-2 bg-gray-900 hover:bg-black h-12"
                >
                  <Music2 size={20} />
                  {connectedAccounts.some(a => a.platform === 'tiktok') ? 'Secured' : 'Secure TikTok'}
                </Button>

                <Button
                  onClick={() => instagramLogin()}
                  disabled={loading || connectedAccounts.some(a => a.platform === 'instagram')}
                  className="flex items-center gap-2 bg-pink-600 hover:bg-pink-700 h-12"
                >
                  <Instagram size={20} />
                  Secure Instagram
                </Button>

                <Button
                  onClick={() => facebookLogin()}
                  disabled={loading || connectedAccounts.some(a => a.platform === 'facebook')}
                  className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 h-12"
                >
                  <Facebook size={20} />
                  Secure Facebook
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Connected Accounts */}
          {connectedAccounts.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Secured Accounts</CardTitle>
                <CardDescription>Your protected social media connections</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {connectedAccounts.map(account => (
                    <div key={account.platform} className="border rounded-lg p-4 flex items-center justify-between bg-green-50">
                      <div className="flex items-center gap-3">
                        {account.platform === 'twitter' && <Twitter className="text-black" size={24} />}
                        {account.platform === 'tiktok' && <Music2 className="text-gray-900" size={24} />}
                        {account.platform === 'instagram' && <Instagram className="text-pink-600" size={24} />}
                        {account.platform === 'facebook' && <Facebook className="text-blue-600" size={24} />}
                        <div>
                          <p className="font-semibold capitalize">{account.platform}</p>
                          <p className="text-sm text-gray-600">{account.userInfo?.username || account.userInfo?.name || account.userInfo?.display_name}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant="secondary" className="bg-green-100 text-green-800">
                          Secured
                        </Badge>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDisconnect(account.platform)}
                          className="text-red-600 hover:text-red-700"
                        >
                          <LogOut size={18} />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* Secure Posting Tab */}
      {activeTab === 'post' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Create Secure Post</CardTitle>
              <CardDescription>Write your content and we'll analyze it for safety</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Textarea
                placeholder="What would you like to share securely?"
                value={postContent}
                onChange={(e) => handleContentChange(e.target.value)}
                className="min-h-[120px]"
              />
              
              {/* Safety Analysis */}
              {safetyScore !== null && (
                <div className="p-3 border rounded-lg bg-gray-50">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-medium">Safety Analysis</span>
                    <Badge className={getSafetyColor(toxicityLevel || 'low')}>
                      {toxicityLevel?.toUpperCase()}
                    </Badge>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div 
                      className={`h-2 rounded-full ${
                        safetyScore >= 70 ? 'bg-green-500' :
                        safetyScore >= 40 ? 'bg-yellow-500' : 'bg-red-500'
                      }`}
                      style={{ width: `${safetyScore}%` }}
                    ></div>
                  </div>
                  <p className="text-xs text-gray-600 mt-1">
                    {safetyScore >= 70 ? 'Safe to post' :
                     safetyScore >= 40 ? 'Review recommended' : 'High risk detected'}
                  </p>
                </div>
              )}

              <div className="space-y-3">
                <Button
                  onClick={handlePostToTwitter}
                  disabled={loading || !postContent.trim() || toxicityLevel === 'high'}
                  className="w-full bg-black hover:bg-gray-800"
                >
                  <Send size={18} className="mr-2" />
                  Post to Twitter
                </Button>

                <div className="flex gap-2">
                  <Input
                    placeholder="Phone number"
                    value={phoneNumber}
                    onChange={e => setPhoneNumber(e.target.value)}
                  />
                  <Button
                    onClick={handleSendWhatsApp}
                    disabled={loading || !phoneNumber.trim() || !postContent.trim() || toxicityLevel === 'high'}
                    className="bg-green-600 hover:bg-green-700"
                  >
                    <MessageCircle size={18} className="mr-2" />
                    WhatsApp
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Safety Guidelines</CardTitle>
              <CardDescription>Best practices for secure social media use</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-start gap-3 p-3 border rounded-lg">
                <CheckCircle className="h-5 w-5 text-green-600 mt-0.5" />
                <div>
                  <p className="font-medium">Avoid Personal Information</p>
                  <p className="text-sm text-gray-600">Don't share addresses, phone numbers, or financial details</p>
                </div>
              </div>
              
              <div className="flex items-start gap-3 p-3 border rounded-lg">
                <CheckCircle className="h-5 w-5 text-green-600 mt-0.5" />
                <div>
                  <p className="font-medium">Be Respectful</p>
                  <p className="text-sm text-gray-600">Avoid harmful language and maintain positive engagement</p>
                </div>
              </div>
              
              <div className="flex items-start gap-3 p-3 border rounded-lg">
                <CheckCircle className="h-5 w-5 text-green-600 mt-0.5" />
                <div>
                  <p className="font-medium">Verify Links</p>
                  <p className="text-sm text-gray-600">Check URLs before sharing to prevent phishing</p>
                </div>
              </div>
              
              <div className="flex items-start gap-3 p-3 border rounded-lg">
                <CheckCircle className="h-5 w-5 text-green-600 mt-0.5" />
                <div>
                  <p className="font-medium">Regular Audits</p>
                  <p className="text-sm text-gray-600">Periodically review your connected accounts and posts</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Content Analysis Tab */}
      {activeTab === 'analyze' && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Scan className="h-5 w-5" />
              Content Safety Analysis
            </CardTitle>
            <CardDescription>
              Analyze your social media content for potential risks and safety concerns
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <Textarea
                placeholder="Paste content here to analyze for safety risks..."
                value={postContent}
                onChange={(e) => handleContentChange(e.target.value)}
                className="min-h-[200px]"
              />
              
              {safetyScore !== null && (
                <div className="p-4 border rounded-lg bg-blue-50">
                  <h4 className="font-semibold mb-3">Analysis Results</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm font-medium">Safety Score</p>
                      <div className="text-2xl font-bold text-blue-600">{safetyScore}%</div>
                    </div>
                    <div>
                      <p className="text-sm font-medium">Risk Level</p>
                      <Badge className={`text-lg ${getSafetyColor(toxicityLevel || 'low')}`}>
                        {toxicityLevel?.toUpperCase()}
                      </Badge>
                    </div>
                  </div>
                  
                  <div className="mt-4">
                    <p className="text-sm font-medium mb-2">Recommendations</p>
                    {safetyScore >= 70 ? (
                      <p className="text-green-600">✓ Content appears safe for posting</p>
                    ) : safetyScore >= 40 ? (
                      <p className="text-yellow-600">⚠ Consider revising for better safety</p>
                    ) : (
                      <p className="text-red-600">✗ High risk detected - significant revisions needed</p>
                    )}
                  </div>
                </div>
              )}
              
              <Button 
                onClick={() => handleContentChange(postContent)}
                className="w-full"
                size="lg"
              >
                <Scan className="h-4 w-4 mr-2" />
                Analyze Content Safety
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};
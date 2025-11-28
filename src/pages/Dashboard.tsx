// src/pages/Dashboard.tsx - CORRECTED (No AppLayout)
import { useEffect, useState } from "react";
import { Shield, TrendingUp, AlertCircle, ArrowRight, Share2, ScanSearch, History } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

const Dashboard = () => {
  const navigate = useNavigate();
  const [recentScans, setRecentScans] = useState<any[]>([]);
  const [stats, setStats] = useState({ total: 0, thisWeek: 0, avgScore: 0 });

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;

    const { data: scans } = await supabase
      .from('message_analysis')
      .select('*')
      .eq('user_id', session.user.id)
      .order('created_at', { ascending: false })
      .limit(10);

    if (scans) {
      setRecentScans(scans);
      const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
      const weekScans = scans.filter(s => new Date(s.created_at) > weekAgo);
      setStats({
        total: scans.length,
        thisWeek: weekScans.length,
        avgScore: scans.length ? Math.round(scans.reduce((a, b) => a + b.toxicity_score, 0) / scans.length) : 0
      });
    }
  };

  const chartData = recentScans.slice(0, 7).reverse().map((scan, idx) => ({
    name: `Scan ${idx + 1}`,
    score: scan.toxicity_score
  }));

  return (
    // REMOVED AppLayout wrapper - it's now in App.tsx
    <div className="container max-w-6xl mx-auto py-8 px-4">
      <div className="mb-8">
        <h1 className="text-4xl font-bold mb-2">Dashboard</h1>
        <p className="text-muted-foreground">Overview of your digital safety activity</p>
      </div>

      {/* Quick Actions */}
      <Card className="p-6 mb-8">
        <h2 className="text-xl font-semibold mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Button 
            onClick={() => navigate("/scanner")}
            className="h-20 flex flex-col gap-2 hover:scale-105 transition-transform"
            variant="outline"
          >
            <ScanSearch className="h-6 w-6" />
            <span>Start New Scan</span>
          </Button>
          
          <Button 
            onClick={() => navigate("/social-media")}
            className="h-20 flex flex-col gap-2 border-2 border-green-200 bg-green-50 hover:bg-green-100 hover:scale-105 transition-transform"
            variant="outline"
          >
            <Share2 className="h-6 w-6 text-green-600" />
            <span>Social Media Safety</span>
            <span className="text-xs text-green-600 bg-green-100 px-2 py-1 rounded-full">New Feature</span>
          </Button>
          
          <Button 
            onClick={() => navigate("/history")}
            className="h-20 flex flex-col gap-2 hover:scale-105 transition-transform"
            variant="outline"
          >
            <History className="h-6 w-6" />
            <span>View History</span>
          </Button>
        </div>
      </Card>

      {/* Rest of your dashboard content remains the same */}
      <div className="grid md:grid-cols-3 gap-6 mb-8">
        <Card className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Total Scans</p>
              <p className="text-3xl font-bold">{stats.total}</p>
            </div>
            <Shield className="h-8 w-8 text-primary" />
          </div>
        </Card>
        
        {/* ... rest of your stats and content */}
      </div>

      {/* Recent Scans section */}
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-2xl font-semibold">Recent Scans</h2>
        <Button variant="outline" onClick={() => navigate("/history")}>
          View All <ArrowRight className="ml-2 h-4 w-4" />
        </Button>
      </div>

      <div className="space-y-4">
        {recentScans.length === 0 ? (
          <Card className="p-8 text-center">
            <p className="text-muted-foreground mb-4">No scans yet. Start analyzing messages to see them here.</p>
            <Button onClick={() => navigate("/scanner")}>Start Scanning</Button>
          </Card>
        ) : (
          recentScans.slice(0, 5).map((scan) => (
            <Card key={scan.id} className="p-4 hover:shadow-md transition-smooth">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <p className="text-sm text-muted-foreground mb-1">
                    {new Date(scan.created_at).toLocaleDateString()}
                  </p>
                  <p className="line-clamp-2 mb-2">{scan.original_text}</p>
                  <div className="flex gap-2">
                    {scan.categories?.map((cat: string) => (
                      <span key={cat} className="text-xs px-2 py-1 bg-secondary rounded">{cat}</span>
                    ))}
                  </div>
                </div>
                <div className="text-right ml-4">
                  <div className="text-2xl font-bold text-primary">{scan.toxicity_score}</div>
                  <div className="text-xs text-muted-foreground">Score</div>
                </div>
              </div>
            </Card>
          ))
        )}
      </div>
    </div>
  );
};

export default Dashboard;
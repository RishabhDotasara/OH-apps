'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { ApiClient } from "@/lib/apiclient";
import { Loader2, UserPlus, CheckCircle, AlertTriangle } from 'lucide-react';

function getCookie(name: string) {
  const cookies = document.cookie.split("; ");

  for (const c of cookies) {
    const [key, value] = c.split("=");
    if (key === name) return value;
  }

  return null;
}

export default function RegisterPage() {
  const [vcName, setVcName] = useState('');
  const [loading, setLoading] = useState(false);
  const [checkingCookie, setCheckingCookie] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const router = useRouter();
  const params = useSearchParams();
  const startup_id = params.get("startup_id");

  useEffect(() => {
    const vc_id = getCookie("vc_id");

    if (vc_id) {
      router.replace(`/schedule?vc_id=${vc_id}${startup_id ? `&startup_id=${startup_id}` : ""}`);
      return;
    }

    setCheckingCookie(false);
  }, [router, startup_id]);

  if (checkingCookie) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-gray-600" />
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!vcName.trim()) {
      setError("VC name required");
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const response = await ApiClient.registerVC({ name: vcName.trim() });

      router.push(`/schedule?vc_id=${response.vc_id}${startup_id ? `&startup_id=${startup_id}` : ""}`);

    } catch (err) {
      setError("Registration failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-white flex items-center justify-center p-6">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Register as VC</CardTitle>
          <CardDescription>Create a temporary account</CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">

            {error && (
              <div className="flex items-center p-2 border rounded">
                <AlertTriangle className="h-4 w-4 mr-2" />
                {error}
              </div>
            )}

            <div>
              <Label>VC Name</Label>
              <Input
                value={vcName}
                onChange={(e) => setVcName(e.target.value)}
              />
            </div>

            <Button type="submit" disabled={loading}>
              {loading ? <Loader2 className="animate-spin" /> : "Register"}
            </Button>

          </form>
        </CardContent>
      </Card>
    </div>
  );
}
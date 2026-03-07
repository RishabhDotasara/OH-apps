'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { RefreshCw, Shield, Clock, CheckCircle, Calendar, AlertTriangle } from 'lucide-react';
import { ApiClient } from '@/lib/apiclient';
import { Meeting } from '@/types/meeting';

export default function AdminPage() {
    const [meetings, setMeetings] = useState<Meeting[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState<string | null>(null);
    const [adminKey, setAdminKey] = useState('');
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [completingMeeting, setCompletingMeeting] = useState<string | null>(null);

    // Check for stored admin key on mount
    useEffect(() => {
        const storedAdminKey = localStorage.getItem('admin_key');
        if (storedAdminKey === 'admin123') {
            setAdminKey(storedAdminKey);
            setIsAuthenticated(true);
        }
    }, []);

    const fetchMeetings = async () => {
        try {
            setLoading(true);
            setError(null);
            const data = await ApiClient.getActiveMeetings();
            setMeetings(data);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to fetch meetings');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (isAuthenticated) {
            fetchMeetings();
            // Refresh every 30 seconds
            const interval = setInterval(fetchMeetings, 30000);
            return () => clearInterval(interval);
        }
    }, [isAuthenticated]);

    const handleLogin = (e: React.FormEvent) => {
        e.preventDefault();
        // Simple admin authentication - you can enhance this
        if (adminKey === 'admin123') {
            localStorage.setItem('admin_key', adminKey);
            setIsAuthenticated(true);
            setError(null);
            fetchMeetings();
        } else {
            setError('Invalid admin key');
        }
    };

    const handleLogout = () => {
        localStorage.removeItem('admin_key');
        setIsAuthenticated(false);
        setAdminKey('');
        setMeetings([]);
        setError(null);
        setSuccess(null);
    };

    const handleCompleteMeeting = async (meetingId: string) => {
        try {
            setCompletingMeeting(meetingId);
            setError(null);
            setSuccess(null);
            
            await ApiClient.adminCompleteMeeting(meetingId, adminKey);
            
            setSuccess('Meeting completed successfully');
            fetchMeetings(); // Refresh the list
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to complete meeting');
        } finally {
            setCompletingMeeting(null);
        }
    };

    const formatTime = (date: Date) => {
        return date.toLocaleTimeString('en-US', {
            hour12: false,
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    const formatDate = (date: Date) => {
        return date.toLocaleDateString('en-US', {
            weekday: 'short',
            month: 'short',
            day: 'numeric'
        });
    };

    const getTimeStatus = (meeting: Meeting) => {
        const now = new Date();
        const start = new Date(meeting.start);
        const end = new Date(meeting.end);
        
        if (now < start) {
            const minutesUntil = Math.round((start.getTime() - now.getTime()) / (1000 * 60));
            return { 
                status: 'upcoming', 
                variant: 'outline' as const,
                details: `starts in ${minutesUntil}m`,
                canComplete: false
            };
        } else if (now >= start && now <= end) {
            const minutesRemaining = Math.round((end.getTime() - now.getTime()) / (1000 * 60));
            return { 
                status: 'active', 
                variant: 'default' as const,
                details: `${minutesRemaining}m remaining`,
                canComplete: true
            };
        } else {
            return { 
                status: 'auto-completed', 
                variant: 'secondary' as const,
                details: 'finished',
                canComplete: false
            };
        }
    };

    const getMeetingStats = () => {
        const total = meetings.length;
        const active = meetings.filter(m => getTimeStatus(m).status === 'active').length;
        const upcoming = meetings.filter(m => getTimeStatus(m).status === 'upcoming').length;
        const completed = meetings.filter(m => getTimeStatus(m).status === 'auto-completed').length;
        
        return { total, active, upcoming, completed };
    };

    if (!isAuthenticated) {
        return (
            <div className="min-h-screen bg-gray-50 p-6">
                <div className="mx-auto max-w-md">
                    <Card className="mt-32">
                        <CardHeader className="text-center">
                            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-blue-100">
                                <Shield className="h-6 w-6 text-blue-600" />
                            </div>
                            <CardTitle>Admin Access</CardTitle>
                            <CardDescription>
                                Enter the admin key to access meeting management
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <form onSubmit={handleLogin} className="space-y-4">
                                <div>
                                    <Label htmlFor="adminKey">Admin Key</Label>
                                    <Input
                                        id="adminKey"
                                        type="password"
                                        value={adminKey}
                                        onChange={(e) => setAdminKey(e.target.value)}
                                        placeholder="Enter admin key"
                                    />
                                    <p className="text-xs text-muted-foreground mt-2">
                                        Your admin key will be remembered for future visits
                                    </p>
                                </div>
                                {error && (
                                    <Alert className="border-red-200 bg-red-50">
                                        <AlertTriangle className="h-4 w-4 text-red-600" />
                                        <AlertDescription className="text-red-800">
                                            {error}
                                        </AlertDescription>
                                    </Alert>
                                )}
                                <Button type="submit" className="w-full">
                                    <Shield className="mr-2 h-4 w-4" />
                                    Access Admin Panel
                                </Button>
                            </form>
                        </CardContent>
                    </Card>
                </div>
            </div>
        );
    }

    const stats = getMeetingStats();

    return (
        <div className="min-h-screen bg-gray-50 p-6">
            <div className="mx-auto max-w-7xl">
                <div className="mb-8 flex items-center justify-between">
                    <div>
                        <h1 className="text-3xl font-bold text-gray-900 flex items-center">
                            <Shield className="mr-2 h-8 w-8" />
                            Admin Dashboard
                        </h1>
                        <p className="mt-2 text-gray-600">Manage meeting statuses and room operations</p>
                    </div>
                    <div className="flex gap-2">
                        <Button onClick={fetchMeetings} variant="outline" size="sm" disabled={loading}>
                            <RefreshCw className={`mr-2 h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                            Refresh
                        </Button>
                        <Button 
                            onClick={handleLogout} 
                            variant="outline" 
                            size="sm"
                        >
                            Logout
                        </Button>
                    </div>
                </div>

                {(error || success) && (
                    <div className="mb-6">
                        {error && (
                            <Alert className="border-red-200 bg-red-50 mb-4">
                                <AlertTriangle className="h-4 w-4 text-red-600" />
                                <AlertDescription className="text-red-800">
                                    {error}
                                </AlertDescription>
                            </Alert>
                        )}
                        {success && (
                            <Alert className="border-green-200 bg-green-50">
                                <CheckCircle className="h-4 w-4 text-green-600" />
                                <AlertDescription className="text-green-800">
                                    {success}
                                </AlertDescription>
                            </Alert>
                        )}
                    </div>
                )}

                <div className="grid gap-6 md:grid-cols-4 mb-8">
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Total Meetings</CardTitle>
                            <Calendar className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{stats.total}</div>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Active Now</CardTitle>
                            <Clock className="h-4 w-4 text-green-600" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold text-green-600">{stats.active}</div>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Upcoming</CardTitle>
                            <Calendar className="h-4 w-4 text-blue-600" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold text-blue-600">{stats.upcoming}</div>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Completed</CardTitle>
                            <CheckCircle className="h-4 w-4 text-gray-600" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold text-gray-600">{stats.completed}</div>
                        </CardContent>
                    </Card>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle>Meeting Management</CardTitle>
                        <CardDescription>
                            Monitor and manage all active meetings. Meetings are automatically completed when their time ends.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        {loading && meetings.length === 0 ? (
                            <div className="flex items-center justify-center py-12">
                                <RefreshCw className="h-8 w-8 animate-spin text-gray-400" />
                                <span className="ml-2 text-gray-600">Loading meetings...</span>
                            </div>
                        ) : meetings.length === 0 ? (
                            <div className="flex flex-col items-center justify-center py-12">
                                <Calendar className="h-12 w-12 text-gray-400 mb-4" />
                                <h3 className="text-lg font-medium text-gray-900 mb-2">No meetings scheduled</h3>
                                <p className="text-gray-600">All meetings will appear here once scheduled.</p>
                            </div>
                        ) : (
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Meeting ID</TableHead>
                                        <TableHead>Room</TableHead>
                                        <TableHead>Date</TableHead>
                                        <TableHead>Time</TableHead>
                                        <TableHead>Duration</TableHead>
                                        <TableHead>Startup</TableHead>
                                        <TableHead>VC</TableHead>
                                        <TableHead>Status</TableHead>
                                        <TableHead className="text-right">Actions</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {meetings
                                        .sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime())
                                        .map((meeting) => {
                                            const timeStatus = getTimeStatus(meeting);
                                            return (
                                                <TableRow key={meeting.id}>
                                                    <TableCell className="font-mono text-sm">
                                                        {meeting.id.substring(0, 8)}...
                                                    </TableCell>
                                                    <TableCell>
                                                        <Badge variant="outline" className="border-blue-300 text-blue-700 bg-blue-50">
                                                            {meeting.roomName || `Room ${meeting.roomId}`}
                                                        </Badge>
                                                    </TableCell>
                                                    <TableCell>{formatDate(new Date(meeting.start))}</TableCell>
                                                    <TableCell>
                                                        {formatTime(new Date(meeting.start))} - {formatTime(new Date(meeting.end))}
                                                    </TableCell>
                                                    <TableCell>
                                                        {meeting.durationMinutes || Math.round((new Date(meeting.end).getTime() - new Date(meeting.start).getTime()) / (1000 * 60))} min
                                                    </TableCell>
                                                    <TableCell>
                                                        {meeting.startup_name ? (
                                                            <div>
                                                                <div className="font-semibold">{meeting.startup_name}</div>
                                                                <div className="font-mono text-xs text-muted-foreground">{meeting.startup_id}</div>
                                                            </div>
                                                        ) : (
                                                            <div className="font-mono text-sm">{meeting.startup_id || 'N/A'}</div>
                                                        )}
                                                    </TableCell>
                                                    <TableCell className="font-mono text-sm">{meeting.vc_id || 'N/A'}</TableCell>
                                                    <TableCell>
                                                        <Badge variant={timeStatus.variant}>
                                                            {timeStatus.status}
                                                        </Badge>
                                                        {timeStatus.details && (
                                                            <div className="text-xs text-muted-foreground mt-1">
                                                                {timeStatus.details}
                                                            </div>
                                                        )}
                                                    </TableCell>
                                                    <TableCell className="text-right">
                                                        {timeStatus.canComplete && (
                                                            <Button
                                                                variant="outline"
                                                                size="sm"
                                                                onClick={() => handleCompleteMeeting(meeting.id)}
                                                                disabled={completingMeeting === meeting.id}
                                                                className="text-green-600 hover:text-green-700"
                                                            >
                                                                {completingMeeting === meeting.id ? (
                                                                    <RefreshCw className="h-4 w-4 animate-spin" />
                                                                ) : (
                                                                    <>
                                                                        <CheckCircle className="h-4 w-4 mr-1" />
                                                                        Complete
                                                                    </>
                                                                )}
                                                            </Button>
                                                        )}
                                                    </TableCell>
                                                </TableRow>
                                            );
                                        })}
                                </TableBody>
                            </Table>
                        )}
                    </CardContent>
                </Card>

                <Card className="mt-6">
                    <CardHeader>
                        <CardTitle className="text-sm text-muted-foreground">Admin Notes</CardTitle>
                    </CardHeader>
                    <CardContent className="text-sm text-muted-foreground space-y-2">
                        <p>• Meetings are automatically completed when their scheduled end time is reached</p>
                        <p>• Use "Complete" button to manually end active meetings early</p>
                        <p>• Only active meetings can be manually completed</p>
                        <p>• Data is automatically backed up to Redis for crash recovery</p>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

import { Trash2, RefreshCw, Calendar, Clock } from 'lucide-react';
import { ApiClient } from '@/lib/apiclient';
import { Meeting } from '@/types/meeting';

export default function Dashboard() {
    const [meetings, setMeetings] = useState<Meeting[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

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
        fetchMeetings();

        // Refresh every 30 seconds
        const interval = setInterval(fetchMeetings, 30000);
        return () => clearInterval(interval);
    }, []);

    const handleCancelMeeting = async (meetingId: string) => {
        try {
            await ApiClient.cancelMeeting(meetingId);
            setMeetings(meetings.filter(meeting => meeting.id !== meetingId));
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to cancel meeting');
        }
    };

    const formatTime = (date: Date) => {
        return date.toLocaleTimeString('en-US', {
            hour12: false,
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    const getTimeStatus = (meeting: Meeting) => {
        const now = new Date();
        const start = new Date(meeting.start);
        const end = new Date(meeting.end);

        if (now < start) {
            return { status: 'upcoming', variant: 'secondary' as const };
        } else if (now >= start && now <= end) {
            return { status: 'active', variant: 'default' as const };
        } else {
            return { status: 'completed', variant: 'outline' as const };
        }
    };

    if (loading && meetings.length === 0) {
        return (
            <div className="min-h-screen bg-gray-50 p-6">
                <div className="mx-auto max-w-7xl">
                    <div className="mb-8">
                        <h1 className="text-3xl font-bold text-gray-900">VC Dashboard</h1>
                        <p className="mt-2 text-gray-600">Monitor all active meetings</p>
                    </div>
                    <Card>
                        <CardContent className="flex items-center justify-center p-8">
                            <RefreshCw className="h-8 w-8 animate-spin text-gray-400" />
                            <span className="ml-2 text-gray-600">Loading meetings...</span>
                        </CardContent>
                    </Card>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50 p-6">
            <div className="mx-auto max-w-7xl">
                <div className="mb-8 flex items-center justify-between">
                    <div>
                        <h1 className="text-3xl font-bold text-gray-900">VC Dashboard</h1>
                        <p className="mt-2 text-gray-600">Monitor all active meetings</p>
                    </div>
                    <div className="flex gap-2">
                        <Button onClick={fetchMeetings} variant="outline" size="sm">
                            <RefreshCw className="mr-2 h-4 w-4" />
                            Refresh
                        </Button>
                        <Button 
                            onClick={() => window.open('/admin', '_blank')} 
                            variant="outline" 
                            size="sm"
                        >
                            Admin Panel
                        </Button>
                        <Button 
                            onClick={() => window.open('/startup-meetings', '_blank')} 
                            variant="outline" 
                            size="sm"
                        >
                            Startup View
                        </Button>
                    </div>
                </div>

                {error && (
                    <Card className="mb-6 border-red-200 bg-red-50">
                        <CardContent className="p-4">
                            <p className="text-red-800">{error}</p>
                        </CardContent>
                    </Card>
                )}

                <div className="grid gap-6 md:grid-cols-3 mb-8">
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Total Meetings</CardTitle>
                            <Calendar className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{meetings.length}</div>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Active Now</CardTitle>
                            <Clock className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">
                                {meetings.filter(m => getTimeStatus(m).status === 'active').length}
                            </div>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Upcoming</CardTitle>
                            <Calendar className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">
                                {meetings.filter(m => getTimeStatus(m).status === 'upcoming').length}
                            </div>
                        </CardContent>
                    </Card>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle>Active Meetings</CardTitle>
                        <CardDescription>
                            All scheduled meetings for today
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        {meetings.length === 0 ? (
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
                                        <TableHead>Time</TableHead>
                                        <TableHead>Duration</TableHead>
                                        <TableHead>VC</TableHead>
                                        <TableHead>Startup</TableHead>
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
                                                    <TableCell>
                                                        {formatTime(new Date(meeting.start))} - {formatTime(new Date(meeting.end))}
                                                    </TableCell>
                                                    <TableCell>
                                                        {meeting.durationMinutes || Math.round((new Date(meeting.end).getTime() - new Date(meeting.start).getTime()) / (1000 * 60))} min
                                                    </TableCell>
                                                    <TableCell>{meeting.vc_id || 'N/A'}</TableCell>
                                                    <TableCell>{meeting.startup_id || 'N/A'}</TableCell>
                                                    <TableCell>
                                                        <Badge variant={timeStatus.variant}>
                                                            {timeStatus.status}
                                                        </Badge>
                                                    </TableCell>
                                                    <TableCell className="text-right">
                                                        <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            onClick={() => handleCancelMeeting(meeting.id)}
                                                            disabled={timeStatus.status === 'completed'}
                                                        >
                                                            <Trash2 className="h-4 w-4" />
                                                        </Button>
                                                    </TableCell>
                                                </TableRow>
                                            );
                                        })}
                                </TableBody>
                            </Table>
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
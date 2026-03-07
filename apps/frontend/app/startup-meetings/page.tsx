'use client';

import { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RefreshCw, Calendar, Clock, Building } from 'lucide-react';
import { ApiClient } from '@/lib/apiclient';
import { Meeting } from '@/types/meeting';

export default function StartupMeetingsPage() {
    const searchParams = useSearchParams();
    const [meetings, setMeetings] = useState<Meeting[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [startupId, setStartupId] = useState<string>(searchParams.get('startup_id') || '');
    const [startupName, setStartupName] = useState<string>(searchParams.get('startup_name') || '');

    const fetchMeetings = async (id: string) => {
        if (!id.trim()) return;
        
        try {
            setLoading(true);
            setError(null);
            const data = await ApiClient.getStartupMeetings(id);
            setMeetings(data);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to fetch meetings');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (startupId) {
            fetchMeetings(startupId);
        }
    }, [startupId]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (startupId.trim()) {
            fetchMeetings(startupId);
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
                details: `in ${minutesUntil}m`
            };
        } else if (now >= start && now <= end) {
            const minutesRemaining = Math.round((end.getTime() - now.getTime()) / (1000 * 60));
            return { 
                status: 'active', 
                variant: 'default' as const,
                details: `${minutesRemaining}m left`
            };
        } else {
            return { 
                status: 'completed', 
                variant: 'secondary' as const,
                details: 'finished'
            };
        }
    };

    return (
        <div className="min-h-screen bg-gray-50 p-6">
            <div className="mx-auto max-w-6xl">
                <div className="mb-8">
                    <h1 className="text-3xl font-bold text-gray-900 mb-2">Startup Meetings</h1>
                    <p className="text-gray-600">View your scheduled meetings and status</p>
                </div>

                <Card className="mb-6">
                    <CardHeader>
                        <CardTitle>Find Your Meetings</CardTitle>
                        <CardDescription>
                            Enter your startup ID to view all your scheduled meetings
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div className="grid gap-4 md:grid-cols-2">
                                <div>
                                    <Label htmlFor="startupId">Startup ID *</Label>
                                    <Input
                                        id="startupId"
                                        value={startupId}
                                        onChange={(e) => setStartupId(e.target.value)}
                                        placeholder="e.g., startup_techcorp_abc123"
                                        className="font-mono"
                                    />
                                </div>
                                <div>
                                    <Label htmlFor="startupName">Startup Name (optional)</Label>
                                    <Input
                                        id="startupName"
                                        value={startupName}
                                        onChange={(e) => setStartupName(e.target.value)}
                                        placeholder="e.g., TechCorp"
                                    />
                                </div>
                            </div>
                            <Button type="submit" disabled={!startupId.trim() || loading}>
                                {loading ? (
                                    <>
                                        <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                                        Loading...
                                    </>
                                ) : (
                                    <>
                                        <Building className="mr-2 h-4 w-4" />
                                        Find Meetings
                                    </>
                                )}
                            </Button>
                        </form>
                    </CardContent>
                </Card>

                {error && (
                    <Card className="mb-6 border-red-200 bg-red-50">
                        <CardContent className="p-4">
                            <p className="text-red-800">{error}</p>
                        </CardContent>
                    </Card>
                )}

                {startupId && !loading && (
                    <div className="grid gap-6 md:grid-cols-3 mb-8">
                        <Card>
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle className="text-sm font-medium">Total Meetings</CardTitle>
                                <Calendar className="h-4 w-4 text-muted-foreground" />
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold">{meetings.length}</div>
                                {startupName && (
                                    <p className="text-xs text-muted-foreground mt-1">{startupName}</p>
                                )}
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
                )}

                {startupId && !loading && (
                    <Card>
                        <CardHeader>
                            <div className="flex items-center justify-between">
                                <div>
                                    <CardTitle>Your Meetings</CardTitle>
                                    <CardDescription>
                                        All meetings for {startupName || startupId}
                                    </CardDescription>
                                </div>
                                <Button 
                                    variant="outline" 
                                    size="sm"
                                    onClick={() => fetchMeetings(startupId)}
                                    disabled={loading}
                                >
                                    <RefreshCw className="mr-2 h-4 w-4" />
                                    Refresh
                                </Button>
                            </div>
                        </CardHeader>
                        <CardContent>
                            {meetings.length === 0 ? (
                                <div className="flex flex-col items-center justify-center py-12">
                                    <Calendar className="h-12 w-12 text-gray-400 mb-4" />
                                    <h3 className="text-lg font-medium text-gray-900 mb-2">No meetings found</h3>
                                    <p className="text-gray-600">You don't have any meetings scheduled yet.</p>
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
                                            <TableHead>VC</TableHead>
                                            <TableHead>Status</TableHead>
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
                                                    </TableRow>
                                                );
                                            })}
                                    </TableBody>
                                </Table>
                            )}
                        </CardContent>
                    </Card>
                )}
            </div>
        </div>
    );
}
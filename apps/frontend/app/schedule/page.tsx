'use client';

import { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Meeting } from '@/types/meeting';
import { Clock, Check, X, Loader2 } from 'lucide-react';
import { ApiClient } from '@/lib/apiclient';

export default function SchedulePage() {
    const searchParams = useSearchParams();
    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState<Meeting | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [progress, setProgress] = useState<string>('');
    const [selectedDuration, setSelectedDuration] = useState<number | null>(null);
    const [showSelection, setShowSelection] = useState(true);

    const vcId = searchParams.get('vc_id');
    const startupId = searchParams.get('startup_id');
    const startupName = searchParams.get('startup_name');

    const scheduleWithDuration = async (durationMinutes: number) => {
        setSelectedDuration(durationMinutes);
        setShowSelection(false);
        setLoading(true);
        setError(null);

        try {
            setProgress('Validating parameters...');
            await new Promise(resolve => setTimeout(resolve, 500));

            setProgress('Finding available slots...');
            await new Promise(resolve => setTimeout(resolve, 800));

            setProgress('Scheduling meeting...');
            const meeting = await ApiClient.scheduleMeeting({
                durationMinutes,
                vc_id: vcId!,
                startup_id: startupId!,          startup_name: startupName!,
            });

            setProgress('Meeting scheduled successfully');
            await new Promise(resolve => setTimeout(resolve, 300));

            setSuccess(meeting);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to schedule meeting');
            setShowSelection(true); // Show selection again on error
        } finally {
            setLoading(false);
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
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    };

    if (!vcId || !startupId || !startupName) {
        return (
            <div className="min-h-screen bg-white p-6">
                <div className="mx-auto max-w-2xl">
                    <Card className="border-gray-300">
                        <CardHeader className="text-center">
                            <CardTitle className="flex items-center justify-center text-gray-900">
                                <X className="mr-2 h-5 w-5" />
                                Invalid Request
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="text-center">
                            <p className="text-gray-600">Missing required URL parameters: vc_id, startup_id, and startup_name</p>
                            <p className="text-sm text-gray-500 mt-2">
                                Example: /schedule?vc_id=vc123&startup_id=startup456&startup_name=MyStartup
                            </p>
                        </CardContent>
                    </Card>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-white p-6">
            <div className="mx-auto max-w-2xl">
                <div className="mb-8 text-center">
                    <h1 className="text-3xl font-bold text-gray-900 mb-2">Meeting Scheduler</h1>
                    <p className="text-gray-600">
                        {showSelection ? 'Select meeting duration' : 'Processing your meeting request'}
                    </p>
                </div>

                <Card className="border-gray-300 shadow-sm">
                    <CardHeader>
                        <CardTitle className="text-center text-gray-900">
                            {showSelection && (
                                <div className="flex items-center justify-center">
                                    <Clock className="mr-2 h-5 w-5" />
                                    Choose Meeting Duration
                                </div>
                            )}
                            {loading && (
                                <div className="flex items-center justify-center">
                                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                                    Scheduling in Progress
                                </div>
                            )}
                            {success && !loading && (
                                <div className="flex items-center justify-center">
                                    <Check className="mr-2 h-5 w-5" />
                                    Meeting Scheduled
                                </div>
                            )}
                            {error && !loading && (
                                <div className="flex items-center justify-center">
                                    <X className="mr-2 h-5 w-5" />
                                    Scheduling Failed
                                </div>
                            )}
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        {showSelection && !loading && (
                            <div className="space-y-6">
                                <div className="space-y-3 pt-4 border-t border-gray-200">
                                    <div className="flex justify-between">
                                        <span className="text-gray-600">Startup Name:</span>
                                        <span className="text-gray-900 font-semibold">{startupName}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-gray-600">VC ID:</span>
                                        <span className="text-gray-900 font-mono">{vcId}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-gray-600">Startup ID:</span>
                                        <span className="text-gray-900 font-mono">{startupId}</span>
                                    </div>
                                </div>

                                <div className="space-y-4 pt-4 border-t border-gray-200">
                                    <p className="text-center text-gray-700 font-medium">
                                        How long would you like the meeting to be?
                                    </p>
                                    
                                    <div className="grid gap-4">
                                        <Button
                                            onClick={() => scheduleWithDuration(15)}
                                            className="w-full h-16 bg-gray-100 hover:bg-gray-200 text-gray-900 border border-gray-300 flex flex-col justify-center"
                                            variant="outline"
                                        >
                                            <div className="flex items-center">
                                                <Clock className="mr-2 h-5 w-5" />
                                                <span className="text-lg font-semibold">15 Minutes</span>
                                            </div>
                                            <span className="text-sm text-gray-600">Quick discussion</span>
                                        </Button>

                                        <Button
                                            onClick={() => scheduleWithDuration(30)}
                                            className="w-full h-16 bg-gray-100 hover:bg-gray-200 text-gray-900 border border-gray-300 flex flex-col justify-center"
                                            variant="outline"
                                        >
                                            <div className="flex items-center">
                                                <Clock className="mr-2 h-5 w-5" />
                                                <span className="text-lg font-semibold">30 Minutes</span>
                                            </div>
                                            <span className="text-sm text-gray-600">Standard meeting</span>
                                        </Button>
                                    </div>
                                </div>
                            </div>
                        )}

                        {loading && (
                            <div className="space-y-6">
                                <div className="text-center">
                                    <p className="text-gray-600 mb-4">{progress}</p>
                                    <div className="w-full bg-gray-200 rounded-full h-2">
                                        <div
                                            className="bg-gray-600 h-2 rounded-full transition-all duration-300"
                                            style={{
                                                width: progress.includes('Validating') ? '25%' :
                                                    progress.includes('Finding') ? '60%' :
                                                        progress.includes('Scheduling') ? '90%' : 
                                                        progress.includes('successfully') ? '100%' : '10%'
                                            }}
                                        ></div>
                                    </div>
                                </div>

                                <div className="space-y-3 pt-4 border-t border-gray-200">
                                    <div className="flex justify-between">
                                        <span className="text-gray-600">VC ID:</span>
                                        <span className="text-gray-900 font-mono">{vcId}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-gray-600">Startup ID:</span>
                                        <span className="text-gray-900 font-mono">{startupId}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-gray-600">Duration:</span>
                                        <span className="text-gray-900">{selectedDuration} minutes</span>
                                    </div>
                                </div>
                            </div>
                        )}

                        {success && !loading && (
                            <div className="space-y-4">
                                <div className="text-center">
                                    <Badge variant="outline" className="border-gray-400 text-gray-700">
                                        Confirmed
                                    </Badge>
                                </div>

                                <div className="space-y-3">
                                    <div className="flex justify-between">
                                        <span className="text-gray-600">Meeting ID:</span>
                                        <Badge variant="outline" className="font-mono border-gray-300 text-gray-700">
                                            {success.id.substring(0, 12)}...
                                        </Badge>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-gray-600">Room:</span>
                                        <Badge variant="outline" className="border-blue-300 text-blue-700 bg-blue-50">
                                            {success.roomName}
                                        </Badge>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-gray-600">Date:</span>
                                        <span className="text-gray-900">{formatDate(success.start)}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-gray-600">Time:</span>
                                        <span className="text-gray-900">
                                            {formatTime(success.start)} - {formatTime(success.end)}
                                        </span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-gray-600">Duration:</span>
                                        <span className="text-gray-900">{selectedDuration} minutes</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-gray-600">Startup:</span>
                                        <span className="text-gray-900 font-semibold">{startupName}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-gray-600">VC:</span>
                                        <span className="text-gray-900 font-mono">{vcId}</span>
                                    </div>
                                </div>

                                <div className="pt-4 border-t border-gray-200 text-center">
                                    <p className="text-sm text-gray-600">
                                        Meeting details have been saved. You may close this window.
                                    </p>
                                </div>
                            </div>
                        )}

                        {error && !loading && (
                            <div className="space-y-4">
                                <div className="text-center">
                                    <Badge variant="outline" className="border-gray-400 text-gray-700">
                                        Failed
                                    </Badge>
                                </div>

                                <div className="text-center">
                                    <p className="text-gray-700 mb-4">{error}</p>
                                    <p className="text-sm text-gray-600">
                                        Please try again or contact support if the issue persists.
                                    </p>
                                </div>

                                <div className="space-y-3 pt-4 border-t border-gray-200">
                                    <div className="flex justify-between">
                                        <span className="text-gray-600">Startup Name:</span>
                                        <span className="text-gray-900 font-semibold">{startupName}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-gray-600">VC ID:</span>
                                        <span className="text-gray-900 font-mono">{vcId}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-gray-600">Startup ID:</span>
                                        <span className="text-gray-900 font-mono">{startupId}</span>
                                    </div>
                                </div>

                                <div className="pt-4 border-t border-gray-200 text-center">
                                    <Button
                                        onClick={() => {
                                            setError(null);
                                            setShowSelection(true);
                                        }}
                                        className="bg-gray-900 hover:bg-gray-700 text-white"
                                    >
                                        Try Again
                                    </Button>
                                </div>
                            </div>
                        )}
                    </CardContent>
                </Card>

                {(success || error) && (
                    <div className="mt-8 text-center">
                        <p className="text-gray-600">
                            <a
                                href={`/dashboard`}
                                className="text-gray-900 underline hover:no-underline"
                            >
                                View Dashboard
                            </a>
                            {' | '}
                            <button
                                onClick={() => window.close()}
                                className="text-gray-900 underline hover:no-underline"
                            >
                                Close Window
                            </button>
                        </p>
                    </div>
                )}
            </div>
        </div>
    );
}
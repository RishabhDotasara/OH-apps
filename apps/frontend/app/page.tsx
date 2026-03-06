// filepath: /home/sinosuke/Documents/oh/frontend/src/app/page.tsx
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Calendar, Users, Clock } from 'lucide-react';

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-6">
      <div className="mx-auto max-w-4xl">
        <div className="text-center mb-12">
          <h1 className="text-5xl font-bold text-gray-900 mb-4">Meeting Scheduler</h1>
          <p className="text-xl text-gray-600">Simple, efficient meeting management for VCs and startups</p>
        </div>

        <div className="grid gap-8 md:grid-cols-2">
          <Card className="shadow-xl border-0 hover:shadow-2xl transition-all duration-300">
            <CardHeader className="text-center">
              <div className="mx-auto w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mb-4">
                <Calendar className="h-6 w-6 text-blue-600" />
              </div>
              <CardTitle className="text-2xl">Schedule Meeting</CardTitle>
              <CardDescription className="text-lg">
                Book a meeting slot with a VC partner
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="space-y-3 mb-6 text-gray-600">
                <li className="flex items-center">
                  <Clock className="mr-2 h-4 w-4 text-green-500" />
                  Quick 30-second booking
                </li>
                <li className="flex items-center">
                  <Users className="mr-2 h-4 w-4 text-green-500" />
                  Automatic VC matching
                </li>
                <li className="flex items-center">
                  <Calendar className="mr-2 h-4 w-4 text-green-500" />
                  Real-time availability
                </li>
              </ul>
              <Link href="/schedule" className="block">
                <Button className="w-full bg-blue-600 hover:bg-blue-700 text-lg py-6">
                  Schedule Now
                </Button>
              </Link>
            </CardContent>
          </Card>

          <Card className="shadow-xl border-0 hover:shadow-2xl transition-all duration-300">
            <CardHeader className="text-center">
              <div className="mx-auto w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center mb-4">
                <Users className="h-6 w-6 text-purple-600" />
              </div>
              <CardTitle className="text-2xl">VC Dashboard</CardTitle>
              <CardDescription className="text-lg">
                Monitor and manage all active meetings
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="space-y-3 mb-6 text-gray-600">
                <li className="flex items-center">
                  <Calendar className="mr-2 h-4 w-4 text-green-500" />
                  Real-time meeting overview
                </li>
                <li className="flex items-center">
                  <Clock className="mr-2 h-4 w-4 text-green-500" />
                  Live status updates
                </li>
                <li className="flex items-center">
                  <Users className="mr-2 h-4 w-4 text-green-500" />
                  Easy cancellation
                </li>
              </ul>
              <Link href="/dashboard" className="block">
                <Button className="w-full bg-purple-600 hover:bg-purple-700 text-lg py-6">
                  View Dashboard
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>

        <div className="mt-16 text-center">
          <div className="bg-white rounded-lg shadow-lg p-8 border">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">How It Works</h2>
            <div className="grid gap-6 md:grid-cols-3">
              <div className="text-center">
                <div className="mx-auto w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center mb-3">
                  <span className="text-blue-600 font-bold">1</span>
                </div>
                <h3 className="font-semibold mb-2">Enter Details</h3>
                <p className="text-gray-600 text-sm">Provide your VC ID and startup information</p>
              </div>
              <div className="text-center">
                <div className="mx-auto w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center mb-3">
                  <span className="text-blue-600 font-bold">2</span>
                </div>
                <h3 className="font-semibold mb-2">Choose Duration</h3>
                <p className="text-gray-600 text-sm">Select meeting length from 15 to 120 minutes</p>
              </div>
              <div className="text-center">
                <div className="mx-auto w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center mb-3">
                  <span className="text-blue-600 font-bold">3</span>
                </div>
                <h3 className="font-semibold mb-2">Get Scheduled</h3>
                <p className="text-gray-600 text-sm">Receive instant confirmation with meeting details</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
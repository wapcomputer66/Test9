'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Checkbox } from '@/components/ui/checkbox';
import { toast } from '@/hooks/use-toast';
import { Eye, EyeOff, Key } from 'lucide-react';

interface Project {
  id: string;
  name: string;
  createdAt: string;
}

interface Raiyat {
  raiyatName: string;
  raiyatColor: string;
  totalRecords: number;
  records: LandRecord[];
}

interface LandRecord {
  id: string;
  timestamp: string;
  raiyatName: string;
  raiyatColor: string;
  jamabandiNumber?: string;
  khataNumber?: string;
  khesraNumber: string;
  rakwa?: string;
  uttar?: string;
  dakshin?: string;
  purab?: string;
  paschim?: string;
  remarks?: string;
  createdAt: string;
}

interface OverviewData {
  project: Project;
  statistics: {
    totalRecords: number;
    totalRaiyats: number;
    totalPayments: number;
  };
  paymentSummary: {
    totalAmount: number;
    receivedAmount: number;
    pendingAmount: number;
    paymentStatus: string;
  };
  charts: {
    recordsByRaiyat: Array<{
      name: string;
      color: string;
      count: number;
      percentage: number;
    }>;
    locationSummary: {
      uttar: number;
      dakshin: number;
      purab: number;
      paschim: number;
    };
  };
  recentActivity: {
    records: Array<{
      id: string;
      khesraNumber: string;
      raiyatName: string;
      timestamp: string;
      createdAt: string;
    }>;
    payments: Array<{
      id: string;
      totalAmount: number;
      receivedAmount: number;
      status: string;
      paymentDate: string;
      createdAt: string;
    }>;
  };
  raiyats: Array<{
    name: string;
    color: string;
    recordCount: number;
  }>;
}

export default function ShareView() {
  const params = useParams();
  const router = useRouter();
  const token = params.token as string;

  const [isLoading, setIsLoading] = useState(false);
  const [isVerified, setIsVerified] = useState(false);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberPassword, setRememberPassword] = useState(false);
  const [error, setError] = useState('');
  const [project, setProject] = useState<Project | null>(null);
  const [recordsData, setRecordsData] = useState<{
    project: Project;
    raiyats: Raiyat[];
    totalRecords: number;
    allRecords: LandRecord[];
  } | null>(null);
  const [overviewData, setOverviewData] = useState<OverviewData | null>(null);
  const [activeTab, setActiveTab] = useState('records');

  // Check if project exists on mount
  useEffect(() => {
    checkProjectExists();
    // Load remembered password if exists
    const rememberedPassword = localStorage.getItem(`remembered_password_${token}`);
    if (rememberedPassword) {
      setPassword(rememberedPassword);
      setRememberPassword(true);
    }
  }, [token]);

  const checkProjectExists = async () => {
    try {
      const response = await fetch(`/api/share/${token}`);
      
      if (response.status === 404) {
        setError('अमान्य शेयर लिंक या लिंक एक्सपायर हो गया है');
        return;
      }

      if (response.ok) {
        const data = await response.json();
        setProject(data.project);
      } else {
        setError('प्रोजेक्ट लोड करने में विफल');
      }
    } catch (error) {
      setError('नेटवर्क त्रुटि');
    }
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!password.trim()) {
      setError('पासवर्ड दर्ज करें');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      const response = await fetch(`/api/share/${token}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: password.trim() })
      });

      if (response.ok) {
        const data = await response.json();
        if (data.verified) {
          setIsVerified(true);
          setProject(data.project);
          
          // Save password if remember is checked
          if (rememberPassword) {
            localStorage.setItem(`remembered_password_${token}`, password.trim());
          } else {
            localStorage.removeItem(`remembered_password_${token}`);
          }
          
          await loadProjectData();
          toast({ title: 'सफलता', description: 'प्रोजेक्ट एक्सेस किया गया' });
        }
      } else {
        const errorData = await response.json();
        setError(errorData.error || 'गलत पासवर्ड');
      }
    } catch (error) {
      setError('नेटवर्क त्रुटि');
    } finally {
      setIsLoading(false);
    }
  };

  const loadProjectData = async () => {
    try {
      // Load records data
      const recordsResponse = await fetch(`/api/share/${token}/records`);
      if (recordsResponse.ok) {
        const recordsData = await recordsResponse.json();
        setRecordsData(recordsData);
      }

      // Load overview data
      const overviewResponse = await fetch(`/api/share/${token}/overview`);
      if (overviewResponse.ok) {
        const overviewData = await overviewResponse.json();
        setOverviewData(overviewData);
      }
    } catch (error) {
      console.error('Failed to load project data:', error);
    }
  };

  if (error && !project) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardContent className="p-6 text-center">
            <div className="text-6xl mb-4">🔒</div>
            <h2 className="text-xl font-semibold mb-2">लिंक एक्सपायर हो गया</h2>
            <p className="text-gray-600 mb-4">{error}</p>
            <Button onClick={() => router.push('/')}>
              होम पेज पर जाएं
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!isVerified) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <CardTitle className="flex items-center justify-center space-x-2">
              <span>🏠</span>
              <span>प्रोजेक्ट एक्सेस</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {project && (
              <div className="text-center">
                <h3 className="font-semibold text-lg">{project.name}</h3>
                <p className="text-sm text-gray-600">पासवर्ड दर्ज करें</p>
              </div>
            )}
            
            <form onSubmit={handlePasswordSubmit} className="space-y-4">
              <div className="relative">
                <div className="relative">
                  <Key className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                  <Input
                    type={showPassword ? "text" : "password"}
                    placeholder="मोबाइल नंबर (पासवर्ड)"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pl-10 pr-10 text-center"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-3 text-gray-400 hover:text-gray-600 transition-colors"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>
              
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="remember-password"
                  checked={rememberPassword}
                  onCheckedChange={(checked) => {
                    setRememberPassword(checked as boolean);
                    if (!checked) {
                      localStorage.removeItem(`remembered_password_${token}`);
                    }
                  }}
                />
                <label
                  htmlFor="remember-password"
                  className="text-sm text-gray-600 cursor-pointer select-none"
                >
                  पासवर्ड याद रखें
                </label>
              </div>
              
              {error && (
                <Alert>
                  <AlertDescription className="text-red-600">
                    {error}
                  </AlertDescription>
                </Alert>
              )}
              
              <Button 
                type="submit" 
                className="w-full"
                disabled={isLoading}
              >
                {isLoading ? 'वेरिफाई हो रहा है...' : 'एक्सेस करें'}
              </Button>
            </form>
            
            <div className="text-xs text-gray-500 text-center">
              <p>प्रोजेक्ट का मोबाइल नंबर पासवर्ड के रूप में उपयोग करें</p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!project || !recordsData || !overviewData) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin text-4xl mb-4">⏳</div>
          <p>लोड हो रहा है...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">{project.name}</h1>
              <p className="text-sm text-gray-600 mt-1">
                📅 {new Date(project.createdAt).toLocaleDateString('hi-IN')}
              </p>
            </div>
            <Badge variant="outline" className="bg-green-50 text-green-700 px-3 py-1 text-sm">
              🔓 शेयर किया गया
            </Badge>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2 mb-6 h-12">
            <TabsTrigger value="records" className="flex items-center space-x-2 text-sm sm:text-base">
              <span>📋</span>
              <span>Records</span>
              <Badge variant="secondary" className="ml-1">{recordsData.totalRecords}</Badge>
            </TabsTrigger>
            <TabsTrigger value="overview" className="flex items-center space-x-2 text-sm sm:text-base">
              <span>📊</span>
              <span>Overview</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="records" className="space-y-6">
            {/* Records Tab Content */}
            <div className="grid gap-6">
              {recordsData.raiyats.map((raiyat) => (
                <Card key={raiyat.raiyatName}>
                  <CardHeader>
                    <CardTitle className="flex items-center space-x-2">
                      <div 
                        className="w-4 h-4 rounded-full"
                        style={{ backgroundColor: raiyat.raiyatColor }}
                      />
                      <span>{raiyat.raiyatName}</span>
                      <Badge variant="outline">{raiyat.totalRecords} रिकॉर्ड</Badge>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[800px] text-sm">
                        <thead>
                          <tr className="border-b bg-gray-50">
                            <th className="text-left p-3 font-semibold text-gray-700 min-w-[80px]">खेसरा</th>
                            <th className="text-left p-3 font-semibold text-gray-700 min-w-[80px]">खाता</th>
                            <th className="text-left p-3 font-semibold text-gray-700 min-w-[80px]">जमाबंदी</th>
                            <th className="text-left p-3 font-semibold text-gray-700 min-w-[80px]">रकवा</th>
                            <th className="text-left p-3 font-semibold text-gray-700 min-w-[100px]">उत्तर</th>
                            <th className="text-left p-3 font-semibold text-gray-700 min-w-[100px]">दक्षिण</th>
                            <th className="text-left p-3 font-semibold text-gray-700 min-w-[100px]">पूर्ब</th>
                            <th className="text-left p-3 font-semibold text-gray-700 min-w-[100px]">पश्चिम</th>
                            <th className="text-left p-3 font-semibold text-gray-700 min-w-[120px]">टिप्पणी</th>
                          </tr>
                        </thead>
                        <tbody>
                          {raiyat.records.map((record, index) => (
                            <tr key={record.id} className={`border-b hover:bg-gray-50 ${index % 2 === 0 ? 'bg-white' : 'bg-gray-50/50'}`}>
                              <td className="p-3 font-medium text-gray-900">{record.khesraNumber}</td>
                              <td className="p-3 text-gray-700">{record.khataNumber || '-'}</td>
                              <td className="p-3 text-gray-700">{record.jamabandiNumber || '-'}</td>
                              <td className="p-3 text-gray-700">{record.rakwa || '-'}</td>
                              <td className="p-3 text-gray-700">{record.uttar || '-'}</td>
                              <td className="p-3 text-gray-700">{record.dakshin || '-'}</td>
                              <td className="p-3 text-gray-700">{record.purab || '-'}</td>
                              <td className="p-3 text-gray-700">{record.paschim || '-'}</td>
                              <td className="p-3 text-gray-700">{record.remarks || '-'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="overview" className="space-y-6">
            {/* Overview Tab Content */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-6">
              <Card className="hover:shadow-md transition-shadow">
                <CardContent className="p-6 text-center">
                  <div className="text-3xl lg:text-4xl font-bold text-blue-600">{overviewData.statistics.totalRecords}</div>
                  <p className="text-sm lg:text-base text-gray-600 mt-2">कुल रिकॉर्ड</p>
                </CardContent>
              </Card>
              <Card className="hover:shadow-md transition-shadow">
                <CardContent className="p-6 text-center">
                  <div className="text-3xl lg:text-4xl font-bold text-green-600">{overviewData.statistics.totalRaiyats}</div>
                  <p className="text-sm lg:text-base text-gray-600 mt-2">कुल रैयत</p>
                </CardContent>
              </Card>
              <Card className="hover:shadow-md transition-shadow">
                <CardContent className="p-6 text-center">
                  <div className="text-3xl lg:text-4xl font-bold text-purple-600">{overviewData.statistics.totalPayments}</div>
                  <p className="text-sm lg:text-base text-gray-600 mt-2">कुल भुगतान</p>
                </CardContent>
              </Card>
            </div>

            {/* Payment Summary */}
            <Card className="hover:shadow-md transition-shadow">
              <CardHeader className="pb-4">
                <CardTitle className="text-xl flex items-center space-x-2">
                  <span>💰</span>
                  <span>भुगतान सारांश</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 lg:gap-6">
                  <div className="text-center p-4 bg-blue-50 rounded-lg">
                    <div className="text-xl lg:text-2xl font-bold text-blue-700">₹{overviewData.paymentSummary.totalAmount.toLocaleString()}</div>
                    <p className="text-sm lg:text-base text-gray-600 mt-1">कुल राशि</p>
                  </div>
                  <div className="text-center p-4 bg-green-50 rounded-lg">
                    <div className="text-xl lg:text-2xl font-bold text-green-700">₹{overviewData.paymentSummary.receivedAmount.toLocaleString()}</div>
                    <p className="text-sm lg:text-base text-gray-600 mt-1">प्राप्त राशि</p>
                  </div>
                  <div className="text-center p-4 bg-orange-50 rounded-lg">
                    <div className="text-xl lg:text-2xl font-bold text-orange-700">₹{overviewData.paymentSummary.pendingAmount.toLocaleString()}</div>
                    <p className="text-sm lg:text-base text-gray-600 mt-1">बाकी राशि</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Raiyat Distribution */}
            <Card className="hover:shadow-md transition-shadow">
              <CardHeader className="pb-4">
                <CardTitle className="text-xl flex items-center space-x-2">
                  <span>🏷️</span>
                  <span>रैयत वितरण</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {overviewData.raiyats.map((raiyat) => (
                    <div key={raiyat.name} className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-2 sm:space-y-0">
                      <div className="flex items-center space-x-3">
                        <div 
                          className="w-5 h-5 rounded-full flex-shrink-0"
                          style={{ backgroundColor: raiyat.color }}
                        />
                        <span className="font-medium text-gray-900">{raiyat.name}</span>
                      </div>
                      <div className="flex items-center space-x-3">
                        <Badge variant="outline" className="px-3 py-1">{raiyat.recordCount} रिकॉर्ड</Badge>
                        <div className="w-32 sm:w-40 bg-gray-200 rounded-full h-3">
                          <div 
                            className="bg-gradient-to-r from-blue-500 to-blue-600 h-3 rounded-full transition-all duration-300"
                            style={{ 
                              width: `${(raiyat.recordCount / overviewData.statistics.totalRecords) * 100}%` 
                            }}
                          />
                        </div>
                        <span className="text-sm text-gray-600 min-w-[3rem] text-right">
                          {Math.round((raiyat.recordCount / overviewData.statistics.totalRecords) * 100)}%
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
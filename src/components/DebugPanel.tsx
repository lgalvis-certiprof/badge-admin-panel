import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ScrollArea } from '@/components/ui/scroll-area';
import { RefreshCw, Bug, Database, Cloud, AlertTriangle, CheckCircle, XCircle } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { format } from "date-fns";
import { es } from "date-fns/locale";

interface Emission {
  id: string;
  recipient_first_name: string;
  recipient_last_name: string;
  recipient_email: string;
  credential_id: string;
  issuer_user_id: string;
  status: string;
  emitted_at: string;
  badge_claimed_emission_id?: string;
  api_response?: any;
  error_message?: string;
}

interface Credential {
  id: string;
  name: string;
  company_name: string;
  badge_claimed_credential_id: string;
  total_limit: number;
  emissions_count: number;
}

const DebugPanel = () => {
  const [emissions, setEmissions] = useState<Emission[]>([]);
  const [credentials, setCredentials] = useState<Credential[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedEmission, setSelectedEmission] = useState<Emission | null>(null);
  const { toast } = useToast();

  const fetchData = async () => {
    try {
      setIsLoading(true);
      
      // Fetch recent emissions
      const { data: emissionsData, error: emissionsError } = await supabase
        .from('emissions')
        .select('*')
        .order('emitted_at', { ascending: false })
        .limit(50);
      
      if (emissionsError) throw emissionsError;

      // Fetch credentials
      const { data: credentialsData, error: credentialsError } = await supabase
        .from('credentials')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (credentialsError) throw credentialsError;

      setEmissions(emissionsData as Emission[]);
      setCredentials(credentialsData as Credential[]);
    } catch (error: any) {
      console.error('Error fetching debug data:', error);
      toast({
        title: "Error",
        description: "No se pudieron cargar los datos de debug.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const getCredentialName = (credentialId: string) => {
    const credential = credentials.find(c => c.id === credentialId);
    return credential ? credential.name : 'Credencial no encontrada';
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'emitted':
        return <Badge variant="default" className="bg-green-500"><CheckCircle className="h-3 w-3 mr-1" />Emitida</Badge>;
      case 'pending':
        return <Badge variant="secondary"><AlertTriangle className="h-3 w-3 mr-1" />Pendiente</Badge>;
      case 'failed':
        return <Badge variant="destructive"><XCircle className="h-3 w-3 mr-1" />Fallida</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const testAPIConnection = async () => {
    try {
      const { data, error } = await supabase.functions.invoke('emit-badge', {
        body: {
          badge_template_id: 'test',
          recipient_email: 'test@example.com',
          recipient_first_name: 'Test',
          recipient_last_name: 'User',
          credential_id: 'test',
          issuer_user_id: 'test',
        },
      });

      toast({
        title: "Test completado",
        description: `Resultado: ${data?.success ? 'Éxito' : 'Error'} - ${data?.error || 'API respondió correctamente'}`,
        variant: data?.success ? "default" : "destructive",
      });
    } catch (error: any) {
      toast({
        title: "Error en test",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Bug className="h-6 w-6 text-orange-500" />
            <div>
              <CardTitle>Panel de Debug</CardTitle>
              <CardDescription>
                Monitor de emisiones y respuestas del API
              </CardDescription>
            </div>
          </div>
          <div className="flex space-x-2">
            <Button variant="outline" size="sm" onClick={testAPIConnection}>
              <Cloud className="h-4 w-4 mr-2" />
              Test API
            </Button>
            <Button variant="outline" size="sm" onClick={fetchData} disabled={isLoading}>
              <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
              Actualizar
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="emissions" className="space-y-4">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="emissions">Emisiones</TabsTrigger>
            <TabsTrigger value="api-responses">Respuestas API</TabsTrigger>
            <TabsTrigger value="statistics">Estadísticas</TabsTrigger>
          </TabsList>

          <TabsContent value="emissions">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Database className="h-5 w-5" />
                  <span>Emisiones Recientes</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Fecha</TableHead>
                        <TableHead>Credencial</TableHead>
                        <TableHead>Receptor</TableHead>
                        <TableHead>Estado</TableHead>
                        <TableHead>Badge ID</TableHead>
                        <TableHead>Acciones</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {emissions.map((emission) => (
                        <TableRow key={emission.id}>
                          <TableCell>
                            {format(new Date(emission.emitted_at), 'dd/MM/yyyy HH:mm', { locale: es })}
                          </TableCell>
                          <TableCell className="max-w-[200px] truncate">
                            {getCredentialName(emission.credential_id)}
                          </TableCell>
                          <TableCell>
                            {emission.recipient_first_name} {emission.recipient_last_name}
                            <br />
                            <span className="text-sm text-muted-foreground">{emission.recipient_email}</span>
                          </TableCell>
                          <TableCell>
                            {getStatusBadge(emission.status)}
                          </TableCell>
                          <TableCell>
                            {emission.badge_claimed_emission_id || 'N/A'}
                          </TableCell>
                          <TableCell>
                            <Button 
                              variant="outline" 
                              size="sm"
                              onClick={() => setSelectedEmission(emission)}
                            >
                              Ver Detalles
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="api-responses">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Cloud className="h-5 w-5" />
                  <span>Respuestas del API</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                {selectedEmission ? (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-lg font-semibold">
                        Emisión: {selectedEmission.recipient_first_name} {selectedEmission.recipient_last_name}
                      </h3>
                      <Button variant="outline" size="sm" onClick={() => setSelectedEmission(null)}>
                        Cerrar
                      </Button>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <h4 className="font-medium mb-2">Información de la Emisión</h4>
                        <div className="bg-muted p-3 rounded text-sm space-y-1">
                          <p><strong>ID:</strong> {selectedEmission.id}</p>
                          <p><strong>Estado:</strong> {selectedEmission.status}</p>
                          <p><strong>Fecha:</strong> {format(new Date(selectedEmission.emitted_at), 'dd/MM/yyyy HH:mm:ss', { locale: es })}</p>
                          <p><strong>Badge ID:</strong> {selectedEmission.badge_claimed_emission_id || 'N/A'}</p>
                        </div>
                      </div>
                      
                      <div>
                        <h4 className="font-medium mb-2">Error (si existe)</h4>
                        <div className="bg-muted p-3 rounded text-sm">
                          {selectedEmission.error_message ? (
                            <p className="text-red-600">{selectedEmission.error_message}</p>
                          ) : (
                            <p className="text-green-600">Sin errores</p>
                          )}
                        </div>
                      </div>
                    </div>

                    <div>
                      <h4 className="font-medium mb-2">Respuesta del API</h4>
                      <ScrollArea className="h-[300px] w-full border rounded p-3">
                        <pre className="text-xs">
                          {selectedEmission.api_response ? 
                            JSON.stringify(selectedEmission.api_response, null, 2) : 
                            'No hay respuesta del API disponible'
                          }
                        </pre>
                      </ScrollArea>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    Selecciona una emisión de la tabla anterior para ver los detalles de la respuesta del API
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="statistics">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg">Total Emisiones</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{emissions.length}</div>
                  <p className="text-sm text-muted-foreground">Últimas 50 emisiones</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg">Emisiones Exitosas</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-green-600">
                    {emissions.filter(e => e.status === 'emitted').length}
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {((emissions.filter(e => e.status === 'emitted').length / emissions.length) * 100).toFixed(1)}% éxito
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg">Emisiones Fallidas</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-red-600">
                    {emissions.filter(e => e.status === 'failed').length}
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {((emissions.filter(e => e.status === 'failed').length / emissions.length) * 100).toFixed(1)}% fallos
                  </p>
                </CardContent>
              </Card>
            </div>

            <Card className="mt-4">
              <CardHeader>
                <CardTitle>Credenciales y Uso</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Credencial</TableHead>
                        <TableHead>Compañía</TableHead>
                        <TableHead>Badge Template ID</TableHead>
                        <TableHead>Emisiones/Total</TableHead>
                        <TableHead>Progreso</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {credentials.map((credential) => (
                        <TableRow key={credential.id}>
                          <TableCell className="font-medium">{credential.name}</TableCell>
                          <TableCell>{credential.company_name}</TableCell>
                          <TableCell className="font-mono text-sm">{credential.badge_claimed_credential_id}</TableCell>
                          <TableCell>
                            {credential.emissions_count}/{credential.total_limit}
                          </TableCell>
                          <TableCell>
                            <div className="w-24 bg-gray-200 rounded-full h-2">
                              <div 
                                className="bg-blue-600 h-2 rounded-full" 
                                style={{ 
                                  width: `${Math.min((credential.emissions_count / credential.total_limit) * 100, 100)}%` 
                                }}
                              />
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
};

export default DebugPanel;
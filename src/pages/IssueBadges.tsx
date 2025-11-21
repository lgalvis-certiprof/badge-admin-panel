import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { ArrowLeft, Shield, Upload, Download, Send, User, Users, Plus, Package, Bug } from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { notify } from "@/lib/notify";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import DebugPanel from '@/components/DebugPanel';

interface Credential {
  id: string;
  name: string;
  company_name: string;
  company_id: string;
  badge_claimed_credential_id: string;
  total_limit: number;
  emissions_count: number;
  expire_at: string | null;
  assigned_user_id: string | null;
}

interface User {
  id: string;
  user_id: string;
  first_name: string;
  last_name: string;
  role: string;
}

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

const IssueBadges = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { profile } = useAuth();
  const { toast } = useToast();
  const selectedCredential = location.state?.credential;
  const directEmission = location.state?.directEmission; // Si viene directamente de una credencial específica

  // All hooks must be declared before any conditional returns
  const [credentials, setCredentials] = useState<Credential[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [emissions, setEmissions] = useState<Emission[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isAssignDialogOpen, setIsAssignDialogOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [assignForm, setAssignForm] = useState({
    credential_id: '',
    user_id: ''
  });

  const [singleForm, setSingleForm] = useState({
    credential_id: selectedCredential?.id || '',
    recipient_first_name: '',
    recipient_last_name: '',
    recipient_email: ''
  });

  const [batchData, setBatchData] = useState('');
  const [selectedCredentialForBatch, setSelectedCredentialForBatch] = useState(selectedCredential?.id || '');
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [batchProgress, setBatchProgress] = useState<{current: number, total: number, processing: boolean}>({
    current: 0,
    total: 0,
    processing: false
  });

  const isAdmin = profile?.role === 'admin';

  // Fetch data
  const fetchData = async () => {
    if (!profile?.user_id) return; // Early exit if no profile
    
    try {
      setIsLoading(true);
      
      // Fetch credentials based on user role
      let credentialsQuery = supabase.from('credentials').select('*');
      
      if (!isAdmin) {
        // Users only see credentials assigned to them
        credentialsQuery = credentialsQuery.eq('assigned_user_id', profile.user_id);
      }
      
      const { data: credentialsData, error: credentialsError } = await credentialsQuery;
      if (credentialsError) throw credentialsError;

      // Fetch users (only if admin)
      let usersData: User[] = [];
      if (isAdmin) {
        const { data, error: usersError } = await supabase
          .from('profiles')
          .select('*')
          .eq('role', 'user')
          .order('first_name');
        if (usersError) throw usersError;
        usersData = data as User[];
      }

      // Fetch emissions for current user
      const { data: emissionsData, error: emissionsError } = await supabase
        .from('emissions')
        .select('*')
        .eq('issuer_user_id', profile.user_id)
        .order('emitted_at', { ascending: false });
      
      if (emissionsError) throw emissionsError;

      setCredentials(credentialsData as Credential[]);
      setUsers(usersData);
      setEmissions(emissionsData as Emission[]);
    } catch (error: any) {
      console.error('Error fetching data:', error);
      toast({
        title: "Error",
        description: "No se pudieron cargar los datos.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [profile?.user_id, isAdmin]);

  // Show loading state if no profile
  if (!profile) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <Shield className="h-12 w-12 text-primary mx-auto mb-4" />
          <p>Cargando...</p>
        </div>
      </div>
    );
  }

  const handleSingleSubmit = async () => {
    const credentialId = directEmission ? selectedCredential?.id : singleForm.credential_id;
    const credential = credentials.find(c => c.id === credentialId);
    
    if (!credentialId || !singleForm.recipient_first_name || !singleForm.recipient_last_name || !singleForm.recipient_email) {
      toast({
        title: "Error",
        description: "Todos los campos son requeridos.",
        variant: "destructive",
      });
      return;
    }

    if (!credential) {
      toast({
        title: "Error",
        description: "Credencial no encontrada.",
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);
    console.log('🚀 Iniciando emisión de badge via n8n...');

    try {
      // Preparar datos para n8n como application/x-www-form-urlencoded
      const params = new URLSearchParams();
      params.set('nombre', singleForm.recipient_first_name);
      params.set('apellido', singleForm.recipient_last_name);
      params.set('credencial_id', credential.badge_claimed_credential_id); // ID de la insignia, no del registro
      params.set('correo', singleForm.recipient_email);
      params.set('expiracion', credential.expire_at || '');
      params.set('nombre_compania', credential.company_name);
      params.set('nombre_credencial', credential.name);
      params.set('id_compania', credential.company_id);
      params.set('timestamp', new Date().toISOString());
      params.set('issuer_user_id', profile.user_id);

      console.log('📤 Enviando datos a n8n como x-www-form-urlencoded');

      // Llamada directa a n8n con URLSearchParams
      const response = await fetch('https://n8n.certiprofuniversity.com/webhook/460414fc-a469-4518-967a-1db4d43a47f0', {
        method: 'POST',
        mode: 'no-cors',
        body: params,
      });

      console.log('📨 Respuesta de n8n enviada');

      // Crear registro local en la base de datos
      const { data: emission, error: emissionError } = await supabase
        .from('emissions')
        .insert({
          credential_id: credentialId,
          issuer_user_id: profile.user_id,
          recipient_email: singleForm.recipient_email,
          recipient_first_name: singleForm.recipient_first_name,
          recipient_last_name: singleForm.recipient_last_name,
          status: 'emitted',
          api_response: { n8n_webhook_sent: true, timestamp: new Date().toISOString() }
        })
        .select()
        .single();

      if (emissionError) {
        console.error('💾 Error al guardar en base de datos:', emissionError);
        toast({
          title: "⚠️ Advertencia",
          description: "Badge enviado a n8n pero error al guardar registro local",
          variant: "destructive",
        });
        return;
      }

      notify.success("✅ Insignia enviada con éxito", {
        description: `La insignia "${credential.name}" ha sido enviada a ${singleForm.recipient_email}`
      });

      setSingleForm({
        credential_id: selectedCredential?.id || '',
        recipient_first_name: '',
        recipient_last_name: '',
        recipient_email: ''
      });

      fetchData(); // Refresh data
    } catch (error: any) {
      console.error('💥 Error al emitir badge:', error);
      toast({
        title: "Error",
        description: error.message || "No se pudo emitir la insignia.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleTestEmission = async () => {
    console.log('🧪 Iniciando prueba de emisión...');
    
    // Verificar que hay credenciales disponibles
    if (credentials.length === 0) {
      toast({
        title: "❌ Sin credenciales",
        description: "No hay credenciales disponibles para la prueba",
        variant: "destructive",
      });
      return;
    }

    const firstCredential = credentials[0];
    
    const testData = {
      badge_template_id: firstCredential.badge_claimed_credential_id,
      recipient_email: "alien@vreinconsulting.com",
      recipient_first_name: "Alien",
      recipient_last_name: "Martinez",
      credential_id: firstCredential.id,
      issuer_user_id: profile.user_id
    };

    console.log('📤 Datos de prueba:', testData);
    console.log('🔑 User ID:', profile.user_id);
    
    try {
      setIsSubmitting(true);
      
      console.log('📡 Llamando al edge function emit-badge...');
      
      // Usar el método oficial de Supabase
      const { data: result, error } = await supabase.functions.invoke('emit-badge', {
        body: testData,
      });

      console.log('📈 Respuesta completa:', { result, error });

      if (error) {
        console.error('💥 Error de Supabase Functions:', error);
        throw new Error(`Supabase Functions Error: ${error.message}`);
      }

      if (!result) {
        throw new Error('No se recibió respuesta de la función');
      }

      if (!result.success) {
        throw new Error(result.error || 'Error desconocido en el resultado');
      }

      toast({
        title: "✅ Prueba exitosa!",
        description: `Badge de prueba emitido correctamente para ${testData.recipient_email}`,
      });

      fetchData(); // Refresh data
    } catch (error: any) {
      console.error('💥 Error detallado en prueba:', error);
      console.error('🔍 Tipo de error:', error.constructor.name);
      console.error('🔍 Mensaje:', error.message);
      
      let errorMessage = error.message;
      
      // Manejar diferentes tipos de errores
      if (error.message.includes('Failed to fetch')) {
        errorMessage = 'No se pudo conectar con la función emit-badge. La función podría no estar desplegada aún.';
      } else if (error.message.includes('404')) {
        errorMessage = 'La función emit-badge no existe. Verifica que esté desplegada correctamente.';
      }
      
      toast({
        title: "❌ Error en prueba",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleTestConnection = async () => {
    console.log('🔧 Probando conexión con edge functions...');
    
    try {
      setIsSubmitting(true);
      
      const { data: result, error } = await supabase.functions.invoke('test-badge', {
        body: { message: 'Hello from frontend!' },
      });

      console.log('🔧 Test result:', { result, error });

      if (error) {
        throw new Error(`Test connection failed: ${error.message}`);
      }

      toast({
        title: "✅ Conexión exitosa!",
        description: "Las edge functions están funcionando correctamente",
      });
    } catch (error: any) {
      console.error('🔧 Test connection error:', error);
      toast({
        title: "❌ Error de conexión",
        description: `Error: ${error.message}`,
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCsvFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setCsvFile(file);
      const reader = new FileReader();
      reader.onload = (e) => {
        const csvContent = e.target?.result as string;
        setBatchData(csvContent);
      };
      reader.readAsText(file);
    }
  };

  const validateBatchData = (lines: string[], credential: Credential) => {
    const availableSlots = credential.total_limit - credential.emissions_count;
    
    if (lines.length > availableSlots) {
      toast({
        title: "Error de validación",
        description: `El CSV contiene ${lines.length} registros pero solo quedan ${availableSlots} emisiones disponibles en esta credencial.`,
        variant: "destructive",
      });
      return false;
    }

    // Validar formato de cada línea
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;
      
      const parts = line.split(',').map(s => s.trim());
      if (parts.length !== 3) {
        toast({
          title: "Error de formato",
          description: `Línea ${i + 1}: Debe contener exactamente 3 campos separados por comas (Nombre, Apellido, Email).`,
          variant: "destructive",
        });
        return false;
      }

      const [firstName, lastName, email] = parts;
      if (!firstName || !lastName || !email) {
        toast({
          title: "Error de datos",
          description: `Línea ${i + 1}: Todos los campos son obligatorios.`,
          variant: "destructive",
        });
        return false;
      }

      // Validar formato de email básico
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        toast({
          title: "Error de email",
          description: `Línea ${i + 1}: El email "${email}" no tiene un formato válido.`,
          variant: "destructive",
        });
        return false;
      }
    }

    return true;
  };

  const handleBatchSubmit = async () => {
    if (!selectedCredentialForBatch || (!batchData.trim() && !csvFile)) {
      toast({
        title: "Error",
        description: "Debes seleccionar una credencial e ingresar datos CSV o subir un archivo.",
        variant: "destructive",
      });
      return;
    }

    const credential = credentials.find(c => c.id === selectedCredentialForBatch);
    if (!credential) {
      toast({
        title: "Error",
        description: "Credencial no encontrada.",
        variant: "destructive",
      });
      return;
    }

    const lines = batchData.trim().split('\n').filter(line => line.trim());
    
    // Validar datos antes de procesar
    if (!validateBatchData(lines, credential)) {
      return;
    }

    const emissions = lines.map(line => {
      const [first_name, last_name, email] = line.split(',').map(s => s.trim());
      return {
        credential_id: selectedCredentialForBatch,
        issuer_user_id: profile.user_id,
        recipient_first_name: first_name,
        recipient_last_name: last_name,
        recipient_email: email,
        status: 'pending'
      };
    });

    setIsSubmitting(true);
    setBatchProgress({ current: 0, total: emissions.length, processing: true });

    try {
      // Procesar emisiones una por una con delay para no saturar n8n
      for (let i = 0; i < emissions.length; i++) {
        const emission = emissions[i];
        setBatchProgress({ current: i + 1, total: emissions.length, processing: true });

        try {
          // Preparar datos para n8n
          const params = new URLSearchParams();
          params.set('nombre', emission.recipient_first_name);
          params.set('apellido', emission.recipient_last_name);
          params.set('credencial_id', credential.badge_claimed_credential_id);
          params.set('correo', emission.recipient_email);
          params.set('expiracion', credential.expire_at || '');
          params.set('nombre_compania', credential.company_name);
          params.set('nombre_credencial', credential.name);
          params.set('id_compania', credential.company_id);
          params.set('timestamp', new Date().toISOString());
          params.set('issuer_user_id', profile.user_id);

          // Llamada a n8n
          await fetch('https://n8n.certiprofuniversity.com/webhook/460414fc-a469-4518-967a-1db4d43a47f0', {
            method: 'POST',
            mode: 'no-cors',
            body: params,
          });

          // Crear registro en base de datos
          const { error: emissionError } = await supabase
            .from('emissions')
            .insert({
              ...emission,
              status: 'emitted',
              api_response: { n8n_webhook_sent: true, timestamp: new Date().toISOString() }
            });

          if (emissionError) {
            console.error(`Error al guardar emisión ${i + 1}:`, emissionError);
          }

          // Delay de 2 segundos entre llamadas para no saturar n8n
          if (i < emissions.length - 1) {
            await new Promise(resolve => setTimeout(resolve, 2000));
          }
        } catch (error) {
          console.error(`Error en emisión ${i + 1}:`, error);
          // Continuar con la siguiente emisión aunque falle una
        }
      }

      toast({
        title: "Lote procesado",
        description: `Se han procesado ${emissions.length} emisiones. Revisa el historial para ver el estado de cada una.`,
      });

      setBatchData('');
      setCsvFile(null);
      setSelectedCredentialForBatch('');
      setBatchProgress({ current: 0, total: 0, processing: false });
      fetchData(); // Refresh data
    } catch (error: any) {
      console.error('Error emitting batch:', error);
      toast({
        title: "Error",
        description: "Hubo un error al procesar el lote de insignias.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
      setBatchProgress({ current: 0, total: 0, processing: false });
    }
  };

  const handleAssignCredential = async () => {
    if (!assignForm.credential_id || !assignForm.user_id) {
      toast({
        title: "Error",
        description: "Debes seleccionar una credencial y un usuario.",
        variant: "destructive",
      });
      return;
    }

    try {
      const { data, error } = await supabase
        .from('credentials')
        .update({ assigned_user_id: assignForm.user_id })
        .eq('id', assignForm.credential_id)
        .select()
        .single();

      if (error) throw error;

      toast({
        title: "Pack asignado",
        description: "El pack de insignias se ha asignado correctamente.",
      });

      setAssignForm({ credential_id: '', user_id: '' });
      setIsAssignDialogOpen(false);
      fetchData(); // Refresh data
    } catch (error: any) {
      console.error('Error assigning credential:', error);
      toast({
        title: "Error",
        description: "No se pudo asignar el pack de insignias.",
        variant: "destructive",
      });
    }
  };

  const getAvailableCredentials = () => {
    return credentials.filter(c => {
      if (isAdmin) {
        // Admins see all credentials
        return true;
      } else {
        // Users only see credentials assigned to them that haven't expired
        const isExpired = c.expire_at && new Date(c.expire_at) < new Date();
        return !isExpired && c.emissions_count < c.total_limit;
      }
    });
  };

  const downloadTemplate = () => {
    const template = 'Juan,Pérez,juan.perez@email.com\nMaría,García,maria.garcia@email.com';
    const blob = new Blob([template], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'plantilla_emisiones.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const getCredentialName = (credentialId: string) => {
    const credential = credentials.find(c => c.id === credentialId);
    return credential ? credential.name : 'Credencial no encontrada';
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center space-x-4">
            <Button variant="outline" size="sm" onClick={() => navigate('/')}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Volver
            </Button>
            <div className="flex items-center space-x-2">
              <Shield className="h-6 w-6 text-primary" />
              <h1 className="text-2xl font-bold">
                {isAdmin ? 'Asignar Packs de Insignias' : 'Emitir Insignias'}
              </h1>
            </div>
          </div>
          {isAdmin && (
            <Dialog open={isAssignDialogOpen} onOpenChange={setIsAssignDialogOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Package className="h-4 w-4 mr-2" />
                  Asignar Pack
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Asignar Pack de Insignias</DialogTitle>
                  <DialogDescription>
                    Asigna un pack de insignias a un usuario para que pueda emitirlas
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="credential">Pack de Insignias</Label>
                    <Select 
                      value={assignForm.credential_id} 
                      onValueChange={(value) => setAssignForm({...assignForm, credential_id: value})}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Selecciona un pack" />
                      </SelectTrigger>
                      <SelectContent>
                        {credentials.filter(c => !c.assigned_user_id).map((credential) => (
                          <SelectItem key={credential.id} value={credential.id}>
                            {credential.name} - {credential.company_name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="user">Usuario</Label>
                    <Select 
                      value={assignForm.user_id} 
                      onValueChange={(value) => setAssignForm({...assignForm, user_id: value})}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Selecciona un usuario" />
                      </SelectTrigger>
                      <SelectContent>
                        {users.map((user) => (
                          <SelectItem key={user.user_id} value={user.user_id}>
                            {user.first_name} {user.last_name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <Button onClick={handleAssignCredential} className="w-full">
                    Asignar Pack
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        {isAdmin ? (
          // Admin view: Show assigned credentials and debug panel
          <Tabs defaultValue="credentials" className="space-y-6">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="credentials">Packs Asignados</TabsTrigger>
              <TabsTrigger value="debug">
                <Bug className="h-4 w-4 mr-2" />
                Debug
              </TabsTrigger>
            </TabsList>

            <TabsContent value="credentials">
              <Card>
                <CardHeader>
                  <CardTitle>Packs de Insignias Asignados</CardTitle>
                  <CardDescription>
                    Gestiona la asignación de packs de insignias a usuarios
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {isLoading ? (
                    <div className="text-center py-8">Cargando datos...</div>
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Pack de Insignias</TableHead>
                          <TableHead>Compañía</TableHead>
                          <TableHead>Usuario Asignado</TableHead>
                          <TableHead>Total/Emitidas</TableHead>
                          <TableHead>Estado</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {credentials.map((credential) => {
                          const assignedUser = users.find(u => u.user_id === credential.assigned_user_id);
                          return (
                            <TableRow key={credential.id}>
                              <TableCell className="font-medium">{credential.name}</TableCell>
                              <TableCell>{credential.company_name}</TableCell>
                              <TableCell>
                                {assignedUser ? (
                                  `${assignedUser.first_name} ${assignedUser.last_name}`
                                ) : (
                                  <Badge variant="secondary">Sin asignar</Badge>
                                )}
                              </TableCell>
                              <TableCell>
                                {credential.emissions_count}/{credential.total_limit}
                              </TableCell>
                              <TableCell>
                                <Badge variant={credential.assigned_user_id ? 'default' : 'outline'}>
                                  {credential.assigned_user_id ? 'Asignado' : 'Disponible'}
                                </Badge>
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="debug">
              <DebugPanel />
            </TabsContent>
          </Tabs>
        ) : (
          // User view: Emit badges from assigned credentials
          <Tabs defaultValue={directEmission ? "single" : "single"} className="space-y-6">
            {!directEmission && (
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="single" className="flex items-center space-x-2">
                  <User className="h-4 w-4" />
                  <span>Individual</span>
                </TabsTrigger>
                <TabsTrigger value="batch" className="flex items-center space-x-2">
                  <Users className="h-4 w-4" />
                  <span>Lote</span>
                </TabsTrigger>
                <TabsTrigger value="history">Historial</TabsTrigger>
              </TabsList>
            )}

          <TabsContent value="single">
            <Card>
              <CardHeader>
                <CardTitle>Emisión Individual{directEmission ? ` - ${selectedCredential?.name}` : ''}</CardTitle>
                <CardDescription>
                  Emite una insignia a un receptor específico
                </CardDescription>
              </CardHeader>
            <CardContent className="space-y-4">
              {!directEmission && (
                <div>
                  <Label htmlFor="credential">Credencial</Label>
                  <Select 
                    value={singleForm.credential_id} 
                    onValueChange={(value) => setSingleForm({...singleForm, credential_id: value})}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecciona una credencial" />
                    </SelectTrigger>
                    <SelectContent>
                      {getAvailableCredentials().map((credential) => (
                        <SelectItem key={credential.id} value={credential.id}>
                          {credential.name} - {credential.company_name} 
                          ({credential.total_limit - credential.emissions_count} restantes)
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              {directEmission && selectedCredential && (
                <div className="p-4 bg-muted rounded-lg">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-medium">{selectedCredential.name}</h4>
                      <p className="text-sm text-muted-foreground">{selectedCredential.company_name}</p>
                    </div>
                    <Badge>
                      {selectedCredential.total_limit - selectedCredential.emissions_count} restantes
                    </Badge>
                  </div>
                </div>
              )}

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="first_name">Nombre</Label>
                    <Input
                      id="first_name"
                      value={singleForm.recipient_first_name}
                      onChange={(e) => setSingleForm({...singleForm, recipient_first_name: e.target.value})}
                    />
                  </div>
                  <div>
                    <Label htmlFor="last_name">Apellido</Label>
                    <Input
                      id="last_name"
                      value={singleForm.recipient_last_name}
                      onChange={(e) => setSingleForm({...singleForm, recipient_last_name: e.target.value})}
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    value={singleForm.recipient_email}
                    onChange={(e) => setSingleForm({...singleForm, recipient_email: e.target.value})}
                  />
                </div>

              <Button 
                onClick={handleSingleSubmit} 
                className="w-full" 
                disabled={isSubmitting || (!directEmission && !singleForm.credential_id)}
              >
                <Send className="h-4 w-4 mr-2" />
                {isSubmitting ? 'Emitiendo...' : 'Emitir Insignia'}
              </Button>
              
              {directEmission && (
                <Button 
                  variant="outline" 
                  className="w-full" 
                  onClick={() => navigate('/my-credentials')}
                >
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Volver a Mis Credenciales
                </Button>
              )}
              
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="batch">
            <Card>
              <CardHeader>
                <CardTitle>Emisión en Lote</CardTitle>
                <CardDescription>
                  Emite insignias a múltiples receptores usando CSV
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="credential_batch">Credencial</Label>
                  <Select 
                    value={selectedCredentialForBatch} 
                    onValueChange={setSelectedCredentialForBatch}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecciona una credencial" />
                    </SelectTrigger>
                    <SelectContent>
                      {getAvailableCredentials().map((credential) => (
                        <SelectItem key={credential.id} value={credential.id}>
                          {credential.name} - {credential.company_name}
                          ({credential.total_limit - credential.emissions_count} restantes)
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <div className="flex justify-between items-center mb-2">
                    <Label>Datos CSV (Nombre, Apellido, Email)</Label>
                    <Button variant="outline" size="sm" onClick={downloadTemplate}>
                      <Download className="h-4 w-4 mr-2" />
                      Descargar Plantilla
                    </Button>
                  </div>
                  
                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="csv_file">Subir archivo CSV</Label>
                      <Input
                        id="csv_file"
                        type="file"
                        accept=".csv"
                        onChange={handleCsvFileUpload}
                        className="cursor-pointer"
                      />
                      {csvFile && (
                        <p className="text-sm text-muted-foreground mt-1">
                          Archivo seleccionado: {csvFile.name}
                        </p>
                      )}
                    </div>
                    
                    <div className="text-center text-muted-foreground">
                      <span className="text-sm">o</span>
                    </div>
                    
                    <div>
                      <Label htmlFor="batch_data">Pegar datos CSV manualmente</Label>
                      <Textarea
                        id="batch_data"
                        rows={6}
                        placeholder="Juan,Pérez,juan.perez@email.com&#10;María,García,maria.garcia@email.com"
                        value={batchData}
                        onChange={(e) => setBatchData(e.target.value)}
                      />
                    </div>
                  </div>
                </div>

                {selectedCredentialForBatch && batchData.trim() && (
                  <div className="p-4 bg-muted rounded-lg">
                    <h4 className="font-medium mb-2">Validación de datos</h4>
                    {(() => {
                      const credential = credentials.find(c => c.id === selectedCredentialForBatch);
                      const lines = batchData.trim().split('\n').filter(line => line.trim());
                      const availableSlots = credential ? credential.total_limit - credential.emissions_count : 0;
                      
                      return (
                        <div className="space-y-2">
                          <p className="text-sm">
                            <span className="font-medium">Registros en CSV:</span> {lines.length}
                          </p>
                          <p className="text-sm">
                            <span className="font-medium">Emisiones disponibles:</span> {availableSlots}
                          </p>
                          {lines.length > availableSlots && (
                            <p className="text-sm text-destructive font-medium">
                              ⚠️ El CSV tiene más registros que emisiones disponibles
                            </p>
                          )}
                        </div>
                      );
                    })()}
                  </div>
                )}

                {batchProgress.processing && (
                  <div className="p-4 bg-muted rounded-lg">
                    <h4 className="font-medium mb-2">Procesando emisiones...</h4>
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span>Progreso:</span>
                        <span>{batchProgress.current} de {batchProgress.total}</span>
                      </div>
                      <div className="w-full bg-background rounded-full h-2">
                        <div 
                          className="bg-primary h-2 rounded-full transition-all duration-300" 
                          style={{ width: `${(batchProgress.current / batchProgress.total) * 100}%` }}
                        ></div>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Se está procesando cada emisión con un delay de 2 segundos para evitar saturar el sistema.
                      </p>
                    </div>
                  </div>
                )}

                <Button 
                  onClick={handleBatchSubmit} 
                  className="w-full" 
                  disabled={isSubmitting || batchProgress.processing || (!batchData.trim() && !csvFile)}
                >
                  <Upload className="h-4 w-4 mr-2" />
                  {isSubmitting ? 'Procesando...' : batchProgress.processing ? 'Enviando emisiones...' : 'Procesar Lote'}
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="history">
            <Card>
              <CardHeader>
                <CardTitle>Historial de Emisiones</CardTitle>
                <CardDescription>
                  Revisa todas las insignias emitidas
                </CardDescription>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <div className="text-center py-8">Cargando historial...</div>
                ) : emissions.length === 0 ? (
                  <div className="text-center py-8">No hay emisiones registradas</div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Receptor</TableHead>
                        <TableHead>Email</TableHead>
                        <TableHead>Credencial</TableHead>
                        <TableHead>Estado</TableHead>
                        <TableHead>Fecha</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {emissions.map((emission) => (
                        <TableRow key={emission.id}>
                          <TableCell>
                            {emission.recipient_first_name} {emission.recipient_last_name}
                          </TableCell>
                          <TableCell>{emission.recipient_email}</TableCell>
                          <TableCell>{getCredentialName(emission.credential_id)}</TableCell>
                          <TableCell>
                            <Badge variant={emission.status === 'emitted' ? 'default' : emission.status === 'pending' ? 'secondary' : 'destructive'}>
                              {emission.status === 'emitted' ? 'Emitida' : emission.status === 'pending' ? 'Pendiente' : 'Error'}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            {format(new Date(emission.emitted_at), "dd/MM/yyyy HH:mm", { locale: es })}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
        )}
      </main>
    </div>
  );
};

export default IssueBadges;
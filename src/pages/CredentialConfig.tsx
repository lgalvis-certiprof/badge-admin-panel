import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Settings, Plus, Edit2, Calendar, Users, Package } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';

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
  created_at: string;
  updated_at: string;
}

interface User {
  id: string;
  user_id: string;
  first_name: string;
  last_name: string;
  role: string;
}

const CredentialConfig = () => {
  const navigate = useNavigate();
  const { profile, isLoading: authLoading } = useAuth();
  const { toast } = useToast();
  
  const [credentials, setCredentials] = useState<Credential[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [selectedCredential, setSelectedCredential] = useState<Credential | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);

  const [form, setForm] = useState({
    name: '',
    company_name: '',
    company_id: '',
    badge_claimed_credential_id: '',
    total_limit: '',
    expire_at: null as Date | null,
    assigned_user_id: ''
  });

  // Fetch credentials and users
  const fetchData = async () => {
    try {
      setIsLoading(true);
      
      // Fetch credentials
      const { data: credentialsData, error: credentialsError } = await supabase
        .from('credentials')
        .select('*')
        .order('created_at', { ascending: false });

      if (credentialsError) throw credentialsError;

      // Fetch users (only regular users for assignment)
      const { data: usersData, error: usersError } = await supabase
        .from('profiles')
        .select('*')
        .eq('role', 'user')
        .order('first_name');

      if (usersError) throw usersError;

      setCredentials(credentialsData as Credential[]);
      setUsers(usersData as User[]);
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

  // ALL HOOKS MUST BE CALLED BEFORE ANY EARLY RETURNS - this is critical!
  useEffect(() => {
    fetchData();
  }, []);
  
  // Show loading while auth is being checked
  if (authLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <p>Cargando...</p>
        </div>
      </div>
    );
  }
  
  // Redirect if not admin
  if (profile && profile.role !== 'admin') {
    return (
      <div className="min-h-screen bg-background">
        <main className="container mx-auto px-4 py-8">
          <Card>
            <CardHeader>
              <CardTitle>Acceso restringido</CardTitle>
              <CardDescription>Necesitas rol administrador para ver esta página.</CardDescription>
            </CardHeader>
            <CardContent>
              <Button variant="outline" onClick={() => navigate('/')}>Volver al inicio</Button>
            </CardContent>
          </Card>
        </main>
      </div>
    );
  }

  const resetForm = () => {
    setForm({
      name: '',
      company_name: '',
      company_id: '',
      badge_claimed_credential_id: '',
      total_limit: '',
      expire_at: null,
      assigned_user_id: ''
    });
  };

  const handleCreate = async () => {
    if (!form.name || !form.company_name || !form.company_id || !form.badge_claimed_credential_id || !form.total_limit) {
      toast({
        title: "Error",
        description: "Todos los campos requeridos deben completarse.",
        variant: "destructive",
      });
      return;
    }

    setIsCreating(true);
    try {
      const { data, error } = await supabase
        .from('credentials')
        .insert([{
          name: form.name,
          company_name: form.company_name,
          company_id: form.company_id,
          badge_claimed_credential_id: form.badge_claimed_credential_id,
          total_limit: parseInt(form.total_limit),
          expire_at: form.expire_at?.toISOString(),
          assigned_user_id: form.assigned_user_id || null
        }])
        .select()
        .single();

      if (error) throw error;

      toast({
        title: "Credencial creada",
        description: "La credencial se ha creado correctamente.",
      });

      resetForm();
      setIsCreateDialogOpen(false);
      fetchData(); // Refresh data
    } catch (error: any) {
      console.error('Error creating credential:', error);
      toast({
        title: "Error",
        description: "No se pudo crear la credencial.",
        variant: "destructive",
      });
    } finally {
      setIsCreating(false);
    }
  };

  const handleEdit = (credential: Credential) => {
    setSelectedCredential(credential);
    setForm({
      name: credential.name,
      company_name: credential.company_name,
      company_id: credential.company_id,
      badge_claimed_credential_id: credential.badge_claimed_credential_id,
      total_limit: credential.total_limit.toString(),
      expire_at: credential.expire_at ? new Date(credential.expire_at) : null,
      assigned_user_id: credential.assigned_user_id || ''
    });
    setIsEditDialogOpen(true);
  };

  const handleUpdate = async () => {
    if (!selectedCredential || !form.name || !form.company_name || !form.company_id || !form.badge_claimed_credential_id || !form.total_limit) {
      toast({
        title: "Error",
        description: "Todos los campos requeridos deben completarse.",
        variant: "destructive",
      });
      return;
    }

    setIsUpdating(true);
    try {
      const { data, error } = await supabase
        .from('credentials')
        .update({
          name: form.name,
          company_name: form.company_name,
          company_id: form.company_id,
          badge_claimed_credential_id: form.badge_claimed_credential_id,
          total_limit: parseInt(form.total_limit),
          expire_at: form.expire_at?.toISOString(),
          assigned_user_id: form.assigned_user_id || null
        })
        .eq('id', selectedCredential.id)
        .select()
        .single();

      if (error) throw error;

      toast({
        title: "Credencial actualizada",
        description: "La credencial se ha actualizado correctamente.",
      });

      resetForm();
      setIsEditDialogOpen(false);
      setSelectedCredential(null);
      fetchData(); // Refresh data
    } catch (error: any) {
      console.error('Error updating credential:', error);
      toast({
        title: "Error",
        description: "No se pudo actualizar la credencial.",
        variant: "destructive",
      });
    } finally {
      setIsUpdating(false);
    }
  };

  const isExpired = (expireDate: string | null) => {
    if (!expireDate) return false;
    return new Date(expireDate) < new Date();
  };

  const renderCredentialDialog = (isEdit = false) => (
    <DialogContent className="max-w-md">
      <DialogHeader>
        <DialogTitle>
          {isEdit ? 'Editar Credencial' : 'Crear Nueva Credencial'}
        </DialogTitle>
        <DialogDescription>
          Configura los detalles de la credencial
        </DialogDescription>
      </DialogHeader>
      <div className="space-y-4">
        <div>
          <Label htmlFor="name">Nombre de la Credencial</Label>
          <Input
            id="name"
            value={form.name}
            onChange={(e) => setForm({...form, name: e.target.value})}
            placeholder="Ej: Certificación React Developer"
          />
        </div>
        
        <div>
          <Label htmlFor="company">Nombre de la Compañía</Label>
          <Input
            id="company"
            value={form.company_name}
            onChange={(e) => setForm({...form, company_name: e.target.value})}
            placeholder="Ej: TechCorp Inc."
          />
        </div>

        <div>
          <Label htmlFor="company_id">ID de la Compañía</Label>
          <Input
            id="company_id"
            value={form.company_id}
            onChange={(e) => setForm({...form, company_id: e.target.value})}
            placeholder="Ej: techcorp-inc"
          />
        </div>

        <div>
          <Label htmlFor="badge_id">ID de la Insignia</Label>
          <Input
            id="badge_id"
            value={form.badge_claimed_credential_id}
            onChange={(e) => setForm({...form, badge_claimed_credential_id: e.target.value})}
            placeholder="Ej: react-dev-cert-2024"
          />
        </div>

        <div>
          <Label htmlFor="limit">Cantidad Límite</Label>
          <Input
            id="limit"
            type="number"
            value={form.total_limit}
            onChange={(e) => setForm({...form, total_limit: e.target.value})}
            placeholder="Ej: 100"
          />
        </div>

        <div>
          <Label>Fecha de Expiración (Opcional)</Label>
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className={cn(
                  "w-full justify-start text-left font-normal",
                  !form.expire_at && "text-muted-foreground"
                )}
              >
                <Calendar className="mr-2 h-4 w-4" />
                {form.expire_at ? format(form.expire_at, "PPP", { locale: es }) : "Sin fecha de expiración"}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <CalendarComponent
                mode="single"
                selected={form.expire_at}
                onSelect={(date) => setForm({...form, expire_at: date})}
                disabled={(date) => date < new Date()}
                initialFocus
                className="p-3 pointer-events-auto"
              />
              <div className="p-3 border-t">
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => setForm({...form, expire_at: null})}
                  className="w-full"
                >
                  Quitar fecha
                </Button>
              </div>
            </PopoverContent>
          </Popover>
        </div>

        <div>
          <Label htmlFor="user">Asignar a Usuario (Opcional)</Label>
          <Select 
            value={form.assigned_user_id} 
            onValueChange={(value) => setForm({...form, assigned_user_id: value === 'none' ? '' : value})}
          >
            <SelectTrigger>
              <SelectValue placeholder="Seleccionar usuario" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">Sin asignar</SelectItem>
              {users.map((user) => (
                <SelectItem key={user.user_id} value={user.user_id}>
                  {user.first_name} {user.last_name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <Button 
          onClick={isEdit ? handleUpdate : handleCreate} 
          className="w-full"
          disabled={!form.name || !form.company_name || !form.company_id || !form.badge_claimed_credential_id || !form.total_limit || (isEdit ? isUpdating : isCreating)}
        >
          {isEdit ? (isUpdating ? 'Actualizando...' : 'Actualizar Credencial') : (isCreating ? 'Creando...' : 'Crear Credencial')}
        </Button>
      </div>
    </DialogContent>
  );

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
              <Settings className="h-6 w-6 text-primary" />
              <h1 className="text-2xl font-bold">Configuración de Credenciales</h1>
            </div>
          </div>
          <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Nueva Credencial
              </Button>
            </DialogTrigger>
            {renderCredentialDialog(false)}
          </Dialog>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        <Card>
          <CardHeader>
            <CardTitle>Gestión de Credenciales</CardTitle>
            <CardDescription>
              Configura y administra todas las credenciales del sistema
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Credencial</TableHead>
                  <TableHead>ID de Insignia</TableHead>
                  <TableHead>Compañía</TableHead>
                  <TableHead>Límite/Emitidas</TableHead>
                  <TableHead>Usuario Asignado</TableHead>
                  <TableHead>Expiración</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead>Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center">
                      Cargando credenciales...
                    </TableCell>
                  </TableRow>
                ) : credentials.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center">
                      No hay credenciales configuradas
                    </TableCell>
                  </TableRow>
                ) : (
                  credentials.map((credential) => {
                    const assignedUser = users.find(u => u.user_id === credential.assigned_user_id);
                    const expired = isExpired(credential.expire_at);
                    
                    return (
                      <TableRow key={credential.id}>
                        <TableCell className="font-medium">{credential.name}</TableCell>
                        <TableCell className="font-mono text-sm">
                          {credential.badge_claimed_credential_id}
                        </TableCell>
                        <TableCell>{credential.company_name}</TableCell>
                        <TableCell>
                          <div className="flex items-center space-x-2">
                            <span>{credential.emissions_count}/{credential.total_limit}</span>
                            <Package className="h-4 w-4 text-muted-foreground" />
                          </div>
                        </TableCell>
                        <TableCell>
                          {assignedUser ? (
                            <div className="flex items-center space-x-2">
                              <Users className="h-4 w-4" />
                              <span>{assignedUser.first_name} {assignedUser.last_name}</span>
                            </div>
                          ) : (
                            <Badge variant="secondary">Sin asignar</Badge>
                          )}
                        </TableCell>
                        <TableCell>
                          {credential.expire_at ? (
                            <div className="flex items-center space-x-2">
                              <Calendar className="h-4 w-4" />
                              <span className={expired ? 'text-destructive' : ''}>
                                {format(new Date(credential.expire_at), "dd/MM/yyyy", { locale: es })}
                              </span>
                            </div>
                          ) : (
                            <Badge variant="outline">Sin expiración</Badge>
                          )}
                        </TableCell>
                        <TableCell>
                          <Badge variant={expired ? 'destructive' : credential.assigned_user_id ? 'default' : 'secondary'}>
                            {expired ? 'Expirada' : credential.assigned_user_id ? 'Asignada' : 'Disponible'}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleEdit(credential)}
                          >
                            <Edit2 className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </main>

      {/* Edit Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        {renderCredentialDialog(true)}
      </Dialog>
    </div>
  );
};

export default CredentialConfig;
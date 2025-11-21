import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { ArrowLeft, Award, Building, Calendar } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { format } from "date-fns";
import { es } from "date-fns/locale";

interface Credential {
  id: string;
  name: string;
  company_name: string;
  company_id: string;
  badge_claimed_credential_id: string;
  total_limit: number;
  emissions_count: number;
  expire_at: string | null;
  created_at: string;
}

const MyCredentials = () => {
  const navigate = useNavigate();
  const { profile, user, isLoading: authLoading } = useAuth();
  const { toast } = useToast();
  const [credentials, setCredentials] = useState<Credential[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Redirect to auth if not authenticated (only after auth loading is complete)
  useEffect(() => {
    if (!authLoading && !user && !profile) {
      navigate('/auth');
    }
  }, [authLoading, user, profile, navigate]);

  // Fetch user's assigned credentials
  useEffect(() => {
    const fetchCredentials = async () => {
      if (!profile) return;
      
      try {
        setIsLoading(true);
        const { data, error } = await supabase
          .from('credentials')
          .select('*')
          .eq('assigned_user_id', profile.user_id)
          .order('created_at', { ascending: false });

        if (error) throw error;
        setCredentials(data as Credential[]);
      } catch (error: any) {
        console.error('Error fetching credentials:', error);
        toast({
          title: "Error",
          description: "No se pudieron cargar las credenciales.",
          variant: "destructive",
        });
      } finally {
        setIsLoading(false);
      }
    };

    fetchCredentials();
  }, [profile, toast]);

  const getProgressPercentage = (emissions: number, total: number) => {
    return (emissions / total) * 100;
  };

  const getStatusColor = (emissions: number, total: number) => {
    const percentage = getProgressPercentage(emissions, total);
    if (percentage >= 90) return 'destructive';
    if (percentage >= 70) return 'secondary';
    return 'default';
  };

  const isExpired = (expireDate: string | null) => {
    if (!expireDate) return false;
    return new Date(expireDate) < new Date();
  };

  if (authLoading || !profile) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <Award className="h-12 w-12 text-primary mx-auto mb-4" />
          <p>Cargando...</p>
        </div>
      </div>
    );
  }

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
              <Award className="h-6 w-6 text-primary" />
              <h1 className="text-2xl font-bold">Mis Credenciales</h1>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        <div className="mb-6">
          <h2 className="text-lg font-semibold mb-2">Credenciales Asignadas</h2>
          <p className="text-muted-foreground">
            Estas son las credenciales que tienes asignadas para emitir insignias.
          </p>
        </div>

        {isLoading ? (
          <div className="text-center py-12">
            <Award className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <p>Cargando credenciales...</p>
          </div>
        ) : credentials.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <Award className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">No tienes credenciales asignadas</h3>
              <p className="text-muted-foreground">
                Contacta con un administrador para que te asigne credenciales.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {credentials.map((credential) => {
              const expired = isExpired(credential.expire_at);
              const remainingEmissions = credential.total_limit - credential.emissions_count;
              const canEmit = !expired && remainingEmissions > 0;

              return (
                <Card key={credential.id} className="hover:shadow-md transition-shadow">
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div>
                        <CardTitle className="text-lg mb-2">{credential.name}</CardTitle>
                        <CardDescription className="flex items-center space-x-1">
                          <Building className="h-4 w-4" />
                          <span>{credential.company_name}</span>
                        </CardDescription>
                      </div>
                      <Badge variant={getStatusColor(credential.emissions_count, credential.total_limit)}>
                        {credential.emissions_count}/{credential.total_limit}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div>
                        <div className="flex justify-between text-sm mb-2">
                          <span>Progreso de emisiones</span>
                          <span>{getProgressPercentage(credential.emissions_count, credential.total_limit).toFixed(1)}%</span>
                        </div>
                        <Progress 
                          value={getProgressPercentage(credential.emissions_count, credential.total_limit)} 
                          className="w-full"
                        />
                      </div>
                      
                      <div className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">ID Credencial:</span>
                          <span className="font-mono text-xs">{credential.badge_claimed_credential_id}</span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">Emisiones restantes:</span>
                          <span className={`font-semibold ${remainingEmissions === 0 ? 'text-destructive' : ''}`}>
                            {remainingEmissions}
                          </span>
                        </div>
                        {credential.expire_at && (
                          <div className="flex justify-between text-sm">
                            <span className="text-muted-foreground">Expira:</span>
                            <span className={`flex items-center space-x-1 ${expired ? 'text-destructive' : ''}`}>
                              <Calendar className="h-3 w-3" />
                              <span>{format(new Date(credential.expire_at), "dd/MM/yyyy", { locale: es })}</span>
                            </span>
                          </div>
                        )}
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">Fecha asignación:</span>
                          <span className="flex items-center space-x-1">
                            <Calendar className="h-3 w-3" />
                            <span>{format(new Date(credential.created_at), "dd/MM/yyyy", { locale: es })}</span>
                          </span>
                        </div>
                      </div>

                      {expired && (
                        <Badge variant="destructive" className="w-full justify-center">
                          Credencial Expirada
                        </Badge>
                      )}

                      <Button 
                        className="w-full" 
                        variant={canEmit ? "default" : "outline"}
                        disabled={!canEmit}
                        onClick={() => navigate('/issue-badges', { 
                          state: { 
                            credential,
                            directEmission: true // Indica que viene directamente de una credencial específica
                          } 
                        })}
                      >
                        {expired ? 'Expirada' : remainingEmissions === 0 ? 'Sin emisiones disponibles' : 'Emitir Insignia'}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
};

export default MyCredentials;

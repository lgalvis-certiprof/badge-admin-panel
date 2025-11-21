import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Users, Award, BarChart, Settings, Shield } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { AppHeader } from '@/components/AppHeader';
import { LoadingScreen, DashboardSkeleton } from '@/components/LoadingScreen';
import { ErrorScreen } from '@/components/ErrorScreen';
const Index = () => {
  const navigate = useNavigate();
  const {
    profile,
    user,
    isLoading,
    signOut,
    refreshProfile
  } = useAuth();
  const [stats, setStats] = useState({
    assignedCredentials: 0,
    totalEmissions: 0
  });

  // Redirect to auth if not authenticated (after auth finishes loading)
  useEffect(() => {
    if (!isLoading && !user) {
      navigate('/auth');
    }
  }, [isLoading, user, navigate]);

  // Fetch stats
  useEffect(() => {
    const fetchStats = async () => {
      if (!profile) return;
      try {
        // Get assigned credentials count
        const {
          data: credentials,
          error: credentialsError
        } = await supabase.from('credentials').select('id').eq('assigned_user_id', profile.user_id);
        if (credentialsError) throw credentialsError;

        // Get total emissions for this user
        const {
          data: emissions,
          error: emissionsError
        } = await supabase.from('emissions').select('id').eq('issuer_user_id', profile.user_id);
        if (emissionsError) throw emissionsError;
        setStats({
          assignedCredentials: credentials?.length || 0,
          totalEmissions: emissions?.length || 0
        });
      } catch (error) {
        console.error('Error fetching stats:', error);
      }
    };
    fetchStats();
  }, [profile]);
  const handleSignOut = async () => {
    try {
      await signOut();
      navigate('/auth');
    } catch (error) {
      console.error('Error signing out:', error);
    }
  };
  if (isLoading) {
    return <DashboardSkeleton />;
  }

  // While redirecting, render nothing
  if (!user) {
    return null;
  }
  if (!profile) {
    return (
      <ErrorScreen
        title="Error de perfil"
        message="No pudimos cargar tu perfil."
        onRetry={refreshProfile}
        onSignOut={handleSignOut}
        showSignOut={true}
      />
    );
  }
  return (
    <div className="min-h-screen bg-background">
      <AppHeader onSignOut={handleSignOut} />

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* Welcome Card */}
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Award className="h-5 w-5" />
                <span>Bienvenido, {profile.first_name}!</span>
              </CardTitle>
              <CardDescription>
                Sistema de gestión de credenciales e insignias digitales
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">
                {profile.role === 'admin' ? 'Como administrador, puedes gestionar usuarios, asignar credenciales y supervisar todas las emisiones de insignias.' : 'Como usuario, puedes ver tus credenciales asignadas y emitir insignias individuales o en lote.'}
              </p>
            </CardContent>
          </Card>

          {/* Quick Stats */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <BarChart className="h-5 w-5" />
                <span>Estadísticas</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div>
                  <p className="text-sm text-muted-foreground">Credenciales asignadas</p>
                  <p className="text-2xl font-bold">{stats.assignedCredentials}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Insignias emitidas</p>
                  <p className="text-2xl font-bold">{stats.totalEmissions}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Navigation Cards */}
          {profile.role === 'admin' && <>
              <Card className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => navigate('/user-management')}>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <Users className="h-5 w-5" />
                    <span>Gestión de Usuarios</span>
                  </CardTitle>
                  <CardDescription>
                    Crear, editar y administrar usuarios del sistema
                  </CardDescription>
                </CardHeader>
              </Card>

              <Card className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => navigate('/credential-config')}>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <Settings className="h-5 w-5" />
                    <span>Configurar Credenciales</span>
                  </CardTitle>
                  <CardDescription>
                    Crear y configurar credenciales con límites y fechas
                  </CardDescription>
                </CardHeader>
              </Card>
            </>}

          

          <Card className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => navigate('/my-credentials')}>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Award className="h-5 w-5" />
                <span>Mis Credenciales</span>
              </CardTitle>
              <CardDescription>
                Ver credenciales asignadas y disponibles
              </CardDescription>
            </CardHeader>
          </Card>

          <Card className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => navigate('/issue-badges')}>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Shield className="h-5 w-5" />
                <span>Asignar credenciales</span>
              </CardTitle>
              <CardDescription>
                Emisión individual y masiva de insignias
              </CardDescription>
            </CardHeader>
          </Card>
        </div>
      </main>
    </div>
  );
};
export default Index;
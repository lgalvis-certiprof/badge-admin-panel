import React from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import logo from '@/assets/logo.png';

interface ErrorScreenProps {
  title?: string;
  message?: string;
  onRetry?: () => void;
  onSignOut?: () => void;
  showSignOut?: boolean;
}

export const ErrorScreen: React.FC<ErrorScreenProps> = ({
  title = 'Error',
  message = 'Ha ocurrido un error inesperado',
  onRetry,
  onSignOut,
  showSignOut = false
}) => {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-4">
            <img src={logo} alt="BadgeClaimed Logo" className="h-12 w-12" />
          </div>
          <CardTitle className="flex items-center justify-center space-x-2">
            <AlertTriangle className="h-5 w-5 text-destructive" />
            <span>{title}</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="text-center space-y-4">
          <p className="text-muted-foreground">{message}</p>
          <div className="flex items-center justify-center gap-3">
            {onRetry && (
              <Button variant="outline" onClick={onRetry}>
                <RefreshCw className="h-4 w-4 mr-2" />
                Reintentar
              </Button>
            )}
            {showSignOut && onSignOut && (
              <Button onClick={onSignOut}>
                Cerrar Sesión
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
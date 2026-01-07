import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Terminal, CheckCircle2, XCircle, AlertCircle } from 'lucide-react';

interface ApiDebugLogProps {
  logs: Array<{
    type: 'info' | 'success' | 'error' | 'warning';
    message: string;
    timestamp: Date;
    data?: string | Record<string, unknown>;
  }>;
}

export default function ApiDebugLog({ logs }: ApiDebugLogProps) {
  const getIcon = (type: string) => {
    switch (type) {
      case 'success':
        return <CheckCircle2 className="w-4 h-4 text-tech-green" />;
      case 'error':
        return <XCircle className="w-4 h-4 text-destructive" />;
      case 'warning':
        return <AlertCircle className="w-4 h-4 text-yellow-500" />;
      default:
        return <Terminal className="w-4 h-4 text-primary" />;
    }
  };

  const getBadgeVariant = (type: string) => {
    switch (type) {
      case 'success':
        return 'default';
      case 'error':
        return 'destructive';
      case 'warning':
        return 'secondary';
      default:
        return 'outline';
    }
  };

  return (
    <Card className="bg-muted/30">
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <Terminal className="w-5 h-5" />
          API调用日志
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ScrollArea className="h-[400px] w-full rounded-md border border-border bg-background/50 p-4">
          <div className="space-y-3">
            {logs.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">
                暂无日志信息
              </p>
            ) : (
              logs.map((log, index) => (
                <div key={index} className="space-y-2">
                  <div className="flex items-start gap-2">
                    {getIcon(log.type)}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <Badge variant={getBadgeVariant(log.type)} className="text-xs">
                          {log.type.toUpperCase()}
                        </Badge>
                        <span className="text-xs text-muted-foreground">
                          {log.timestamp.toLocaleTimeString('zh-CN', {
                            hour: '2-digit',
                            minute: '2-digit',
                            second: '2-digit'
                          })}
                        </span>
                      </div>
                      <p className="text-sm text-foreground break-words">
                        {log.message}
                      </p>
                      {log.data && (
                        <pre className="mt-2 text-xs bg-muted p-2 rounded overflow-x-auto">
                          <code>
                            {typeof log.data === 'string'
                              ? log.data
                              : JSON.stringify(log.data, null, 2)}
                          </code>
                        </pre>
                      )}
                    </div>
                  </div>
                  {index < logs.length - 1 && (
                    <div className="border-b border-border/50" />
                  )}
                </div>
              ))
            )}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}

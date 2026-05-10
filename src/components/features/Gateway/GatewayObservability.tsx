import { Activity, AlertTriangle, ChevronDown, ChevronUp, FolderOpen, Radio, RefreshCw, Search, Shield } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { formatGatewayRequestDuration } from './gatewayPageUtils'
import { GatewayCodeCard, GatewayPathCard, GatewaySectionHeader, GatewayStatCard, GatewaySubCard, GatewaySurfaceCard } from './GatewayShared'
import { MetricBar } from './MetricBar'
import React, { useMemo, useCallback, useState, useRef, useEffect } from 'react'
import { useVirtualizer } from '@tanstack/react-virtual'
import type {
  RequestLog,
  ProcessedRequestLog,
  RequestLogSummary,
  RequestMetrics,
  ErrorHistoryItem,
  StatusSummary,
  IntegrationSummary,
  GatewayStatus,
  GatewayConfig
} from './types'

interface GatewayObservabilityProps {
  colors: any;
  effectiveConfig: GatewayConfig;
  status: GatewayStatus;
  loading: boolean;
  handleRefresh: () => Promise<void>;
  handleClearErrors: () => void;
  errorHistory: ErrorHistoryItem[];
  statusSummary: StatusSummary;
  hasUnsavedChanges: boolean;
  filteredRequestLogSummary: RequestLogSummary;
  integrationSummary: IntegrationSummary;
  logDir: string;
  handleOpenLogDir: () => Promise<void>;
  loadRequestLogs: (limit?: number) => Promise<void>;
  requestLogsLoading: boolean;
  handleClearRequestLogs: () => Promise<void>;
  requestLogs: RequestLog[];
  lastRequestLogsSyncAt: string;
  requestLogOutcome: string;
  setRequestLogOutcome: (value: string) => void;
  requestLogQuery: string;
  setRequestLogQuery: (value: string) => void;
  requestLogSummary: RequestLogSummary;
  requestMetrics: RequestMetrics;
  filteredRequestLogs: RequestLog[];
}

function GatewayErrorHistoryCard({ errorHistory }: { errorHistory: ErrorHistoryItem[] }) {
  const entries = errorHistory.length
    ? errorHistory
    : [{ message: 'No streaming errors yet', firstSeenAt: '-', lastSeenAt: '-', count: 1 }]

  return (
    <GatewayCodeCard title="Streaming / Upstream Error Details">
      <div className="flex flex-col gap-1.5 mt-2">
        {entries.map((item, idx) => (
          <GatewaySubCard key={`${item.message}-${idx}`}>
            <div className="flex justify-between items-start mb-2">
              <div className="flex items-center gap-2">
                <AlertTriangle size={14} />
                <div className="text-sm font-semibold">Error hit {item.count} time(s)</div>
              </div>
              <Badge variant="secondary">{item.lastSeenAt}</Badge>
            </div>
            <pre className="text-xs bg-muted p-3 rounded-md overflow-x-auto whitespace-pre-wrap break-words">
              {`First: ${item.firstSeenAt}\nLatest: ${item.lastSeenAt}\nCount: ${item.count}\n${item.message}`}
            </pre>
          </GatewaySubCard>
        ))}
      </div>
    </GatewayCodeCard>
  )
}

function GatewayObservability({
  colors,
  effectiveConfig,
  status,
  loading,
  handleRefresh,
  handleClearErrors,
  errorHistory,
  statusSummary,
  hasUnsavedChanges,
  filteredRequestLogSummary,
  integrationSummary,
  logDir,
  handleOpenLogDir,
  loadRequestLogs,
  requestLogsLoading,
  handleClearRequestLogs,
  requestLogs,
  lastRequestLogsSyncAt,
  requestLogOutcome,
  setRequestLogOutcome,
  requestLogQuery,
  setRequestLogQuery,
  requestLogSummary,
  requestMetrics,
  filteredRequestLogs}: GatewayObservabilityProps) {
  // Local state for immediate input feedback
  const [searchInput, setSearchInput] = useState(requestLogQuery)
  const timeoutRef = useRef<NodeJS.Timeout | null>(null)
  // Expanded/collapsed state of the recent request details
  const [isRequestDetailExpanded, setIsRequestDetailExpanded] = useState(true)

  // Debounced search handler - fixes memory leak
  const debouncedSetQuery = useCallback((value: string) => {
    // Clear previous timeout
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current)
    }
    // Set a new timeout
    timeoutRef.current = setTimeout(() => {
      setRequestLogQuery(value)
      timeoutRef.current = null
    }, 300)
  }, [setRequestLogQuery])

  // Handle search input change
  const handleSearchChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value
    setSearchInput(value)
    debouncedSetQuery(value)
  }, [debouncedSetQuery])

  // Clean up timeout on unmount
  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current)
      }
    }
  }, [])

  return (
    <>
      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1.1fr)_minmax(340px,0.9fr)] gap-4">
        <GatewaySurfaceCard colors={colors}>
          <div className="flex flex-col gap-3">
            <GatewaySectionHeader
              colors={colors}
              icon={Shield}
              title="Observability Overview"
              actions={(
                <div className="flex items-center gap-2">
                  <Badge variant="default" className="flex items-center gap-1">
                    <Radio size={12} />
                    {`Account pool ${effectiveConfig.strategy}`}
                  </Badge>
                  <Badge variant={effectiveConfig.localOnly ? 'default' : 'secondary'}>{effectiveConfig.localOnly ? 'Local only' : 'Remote allowed'}</Badge>
                  <Badge variant={status.running ? 'default' : 'destructive'}>{status.running ? 'Running' : 'Stopped'}</Badge>
                  <Button variant="outline" size="sm" onClick={handleRefresh} disabled={loading}>
                    <RefreshCw size={14} className={`mr-1 ${loading ? 'animate-spin' : ''}`} />
                    Refresh Status
                  </Button>
                  <Button variant="outline" size="sm" onClick={handleClearErrors} disabled={!errorHistory.length}>
                    Clear Errors
                  </Button>
                </div>
              )}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <GatewayStatCard colors={colors} label="Listen Address" value={statusSummary.listen} />
              <GatewayStatCard colors={colors} label="Request Count" value={statusSummary.requests} />
              <GatewayStatCard colors={colors} label="Routing Strategy" value={statusSummary.routing} />
              <GatewayStatCard colors={colors} label="Exposure" value={statusSummary.exposure} />
              <GatewayStatCard colors={colors} label="Region / Log Level" value={`${statusSummary.region} / ${statusSummary.logLevel}`} />
              <GatewayStatCard colors={colors} label="Last Sync" value={statusSummary.sync} />
            </div>

            <Alert>
              <AlertTitle>Runtime Summary</AlertTitle>
              <AlertDescription>
                {`Error history ${statusSummary.errorCount}, currently ${status.running ? 'running' : 'stopped'}, ${hasUnsavedChanges ? 'page has unsaved changes.' : 'page config is in sync with saved state.'}`}
              </AlertDescription>
            </Alert>

            {/* Prompt Caching stats */}
            {requestLogSummary.requestsWithCache > 0 && (
              <GatewaySubCard>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="text-sm font-semibold">Prompt Caching</div>
                    <Badge variant="default" className="text-xs">Saved {requestLogSummary.costSavings}%</Badge>
                  </div>
                  <div className="flex items-center gap-3 text-xs">
                    <div className="flex items-center gap-1">
                      <span className="text-muted-foreground">Hit rate</span>
                      <span className="font-semibold">{requestLogSummary.cacheHitRate}%</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <span className="text-muted-foreground">Read</span>
                      <span className="font-semibold text-green-600">{requestLogSummary.totalCacheReadTokens.toLocaleString()}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <span className="text-muted-foreground">Write</span>
                      <span className="font-semibold">{requestLogSummary.totalCacheCreationTokens.toLocaleString()}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <span className="text-muted-foreground">I/O</span>
                      <span className="font-semibold">{requestLogSummary.totalInputTokens.toLocaleString()}/{requestLogSummary.totalOutputTokens.toLocaleString()}</span>
                    </div>
                  </div>
                </div>
              </GatewaySubCard>
            )}

            <GatewaySubCard>
              <div className="flex flex-col gap-2">
                <div className="flex justify-between items-center">
                  <div className="text-sm font-semibold">Ops Advice</div>
                  <Badge variant={filteredRequestLogSummary.errors ? 'secondary' : 'default'}>
                    {filteredRequestLogSummary.errors ? 'Check error details first' : 'Check request trends first'}
                  </Badge>
                </div>
                <div className={`text-sm text-muted-foreground`}>
                  Start with the top-level metrics to determine if the anomaly is widespread. Then use error aggregation to identify whether it's an auth issue, rate limit, upstream response, or a streaming interruption. Finally drill down into the recent request details to verify status codes, model, region, upstream source, and error messages.
                </div>
              </div>
            </GatewaySubCard>
          </div>
        </GatewaySurfaceCard>

        <GatewaySurfaceCard colors={colors}>
          <div className="flex flex-col gap-3">
            <GatewaySectionHeader
              colors={colors}
              title="Ops & Troubleshooting"
              badge={<Badge variant={errorHistory.length ? 'secondary' : 'default'}>{integrationSummary.errorDigest}</Badge>}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <GatewayStatCard colors={colors} label="Log Status" value={integrationSummary.logDirState} />
              <GatewayStatCard colors={colors} label="Error Summary" value={integrationSummary.errorDigest} />
            </div>

            <GatewayPathCard
              value={logDir || 'Not retrieved yet'}
              actions={(
                <Button variant="outline" onClick={handleOpenLogDir}>
                  <FolderOpen size={16} className="mr-1" />
                  Open Log Directory
                </Button>
              )}
            />

            <GatewayErrorHistoryCard errorHistory={errorHistory} />
          </div>
        </GatewaySurfaceCard>
      </div>

      <div className="flex flex-col gap-4 mt-4">
        <GatewaySurfaceCard colors={colors}>
          <div className="flex flex-col gap-3">
            <GatewaySectionHeader
              colors={colors}
              icon={Activity}
              title="Request Log"
              actions={(
                <div className="flex items-center gap-2">
                  <Badge variant="default">gateway-request-log.jsonl</Badge>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => loadRequestLogs()}
                    disabled={requestLogsLoading}
                  >
                    <RefreshCw size={14} className={`mr-1 ${requestLogsLoading ? 'animate-spin' : ''}`} />
                    Refresh Logs
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleClearRequestLogs}
                    disabled={requestLogsLoading || !requestLogs.length}
                  >
                    Clear Logs
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleOpenLogDir}
                  >
                    <FolderOpen size={14} className="mr-1" />
                    Open Directory
                  </Button>
                </div>
              )}
            />

            <div className={`text-sm text-muted-foreground`}>
              Shows the last 120 proxy requests, read from the local JSONL file in reverse time order. Last sync: {lastRequestLogsSyncAt}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-[220px_minmax(0,1fr)] gap-3">
              <div className="flex flex-col gap-2">
                <Label htmlFor="outcome-filter">Result Filter</Label>
                <Select value={requestLogOutcome} onValueChange={(value) => setRequestLogOutcome(value || 'all')}>
                  <SelectTrigger id="outcome-filter">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Results</SelectItem>
                    <SelectItem value="success">Success Only</SelectItem>
                    <SelectItem value="stream">Streaming Only</SelectItem>
                    <SelectItem value="error">Errors Only</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="query-search">Keyword Search</Label>
                <div className="relative">
                  <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="query-search"
                    placeholder="Search by model, endpoint, IP, error, upstream source, or Region"
                    value={searchInput}
                    onChange={handleSearchChange}
                    className="pl-9"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
              <GatewayStatCard colors={colors} label="Shown / Total" value={`${filteredRequestLogSummary.total} / ${requestLogSummary.total}`} />
              <GatewayStatCard colors={colors} label="Success / Streaming" value={`${filteredRequestLogSummary.success} / ${filteredRequestLogSummary.streaming}`} />
              <GatewayStatCard colors={colors} label="Error Count" value={filteredRequestLogSummary.errors} />
              <GatewayStatCard colors={colors} label="Latest / Longest Duration" value={filteredRequestLogSummary.latestOccurredAt} detail={filteredRequestLogSummary.maxDurationLabel} />
            </div>

            <GatewayPathCard value={logDir || 'Not retrieved yet'} />

            {/* Request detail table */}
            <div className="flex flex-col gap-3 pt-2">
              <div className="flex justify-between items-center">
                <div className="text-sm font-semibold">Request Details</div>
                <div className="flex items-center gap-2">
                  <Badge variant={filteredRequestLogSummary.errors ? 'destructive' : 'default'}>
                    {filteredRequestLogSummary.errors ? `${filteredRequestLogSummary.errors} error(s)` : 'No errors'}
                  </Badge>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setIsRequestDetailExpanded(!isRequestDetailExpanded)}
                    className="h-6 w-6 p-0"
                  >
                    {isRequestDetailExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                  </Button>
                </div>
              </div>

              {isRequestDetailExpanded && (
                <>
                  {!filteredRequestLogs.length ? (
                    <Alert>
                      <AlertTitle>No request logs</AlertTitle>
                      <AlertDescription>
                        {requestLogs.length
                          ? 'No matches for the current filters. Adjust the result filter or search keyword.'
                          : 'No proxy requests have been written to the local log file yet. Start the proxy and send a request; the latest records will appear here.'}
                      </AlertDescription>
                    </Alert>
                  ) : (
                    <VirtualizedRequestLogTable filteredRequestLogs={filteredRequestLogs} />
                  )}
                </>
              )}
            </div>
          </div>
        </GatewaySurfaceCard>

        <GatewaySurfaceCard colors={colors}>
          <div className="flex flex-col gap-5">
            {/* Header area */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-1 h-5 bg-primary rounded-full"></div>
                <Radio size={18} className="text-primary" />
                <div className="text-base font-semibold text-foreground">Statistics View</div>
              </div>
              <Badge variant={requestMetrics.errorRateLabel === '0%' ? 'default' : 'secondary'} className="text-xs">
                Success {requestMetrics.successRateLabel} / Error {requestMetrics.errorRateLabel}
              </Badge>
            </div>

            {/* Key metrics */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="border rounded-lg p-4 bg-gradient-to-br from-muted/30 to-muted/10 hover:shadow-sm transition-shadow">
                <div className="text-xs text-muted-foreground mb-1.5">Avg Duration</div>
                <div className="text-xl font-bold text-foreground">{requestMetrics.avgDurationLabel}</div>
              </div>
              <div className="border rounded-lg p-4 bg-gradient-to-br from-muted/30 to-muted/10 hover:shadow-sm transition-shadow">
                <div className="text-xs text-muted-foreground mb-1.5">Models</div>
                <div className="text-xl font-bold text-foreground">{requestMetrics.uniqueModels}</div>
              </div>
              <div className="border rounded-lg p-4 bg-gradient-to-br from-muted/30 to-muted/10 hover:shadow-sm transition-shadow">
                <div className="text-xs text-muted-foreground mb-1.5">Upstream Sources</div>
                <div className="text-xl font-bold text-foreground">{requestMetrics.uniqueUpstreams}</div>
              </div>
              <div className="border rounded-lg p-4 bg-gradient-to-br from-muted/30 to-muted/10 hover:shadow-sm transition-shadow">
                <div className="text-xs text-muted-foreground mb-1.5">Samples</div>
                <div className="text-xl font-bold text-foreground">{requestMetrics.total}</div>
              </div>
            </div>

            {/* Statistics visualizations */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* Top Models */}
              <div className="border rounded-lg overflow-hidden bg-card hover:shadow-sm transition-shadow">
                <div className="bg-muted/50 px-4 py-3 border-b">
                  <div className="text-sm font-semibold flex items-center gap-2">
                    <div className="w-1 h-4 bg-primary rounded-full"></div>
                    Top Models
                  </div>
                </div>
                <div className="p-5">
                  {requestMetrics.topModels.length === 0 ? (
                    <div className="text-center py-6 text-muted-foreground text-sm">No data</div>
                  ) : (
                    <div className="space-y-3">
                      {requestMetrics.topModels.map((item: any, idx: number) => (
                        <MetricBar key={idx} label={item.label} count={item.count} percent={item.percent} />
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Top Upstream Sources */}
              <div className="border rounded-lg overflow-hidden bg-card hover:shadow-sm transition-shadow">
                <div className="bg-muted/50 px-4 py-3 border-b">
                  <div className="text-sm font-semibold flex items-center gap-2">
                    <div className="w-1 h-4 bg-primary rounded-full"></div>
                    Top Upstream Sources
                  </div>
                </div>
                <div className="p-5">
                  {requestMetrics.topUpstreams.length === 0 ? (
                    <div className="text-center py-6 text-muted-foreground text-sm">No data</div>
                  ) : (
                    <div className="space-y-3">
                      {requestMetrics.topUpstreams.map((item: any, idx: number) => (
                        <MetricBar key={idx} label={item.label} count={item.count} percent={item.percent} />
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Status code distribution */}
              <div className="border rounded-lg overflow-hidden bg-card hover:shadow-sm transition-shadow">
                <div className="bg-muted/50 px-4 py-3 border-b">
                  <div className="text-sm font-semibold flex items-center gap-2">
                    <div className="w-1 h-4 bg-primary rounded-full"></div>
                    Status Code Distribution
                  </div>
                </div>
                <div className="p-5">
                  {requestMetrics.topStatuses.length === 0 ? (
                    <div className="text-center py-6 text-muted-foreground text-sm">No data</div>
                  ) : (
                    <div className="space-y-3">
                      {requestMetrics.topStatuses.map((item: any, idx: number) => {
                        const statusCode = parseInt(item.label)
                        const isError = statusCode >= 400
                        return (
                          <div key={idx} className="flex items-center gap-3">
                            <Badge
                              variant="outline"
                              className={`text-xs h-6 min-w-[56px] justify-center font-mono ${isError ? 'border-red-500 text-red-500 bg-red-50 dark:bg-red-950/20' : 'bg-green-50 dark:bg-green-950/20'}`}
                            >
                              {item.label}
                            </Badge>
                            <MetricBar label="" count={item.count} percent={item.percent} isError={isError} className="flex-1" />
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* Endpoints & Region */}
              <div className="border rounded-lg overflow-hidden bg-card hover:shadow-sm transition-shadow">
                <div className="bg-muted/50 px-4 py-3 border-b">
                  <div className="text-sm font-semibold flex items-center gap-2">
                    <div className="w-1 h-4 bg-primary rounded-full"></div>
                    Endpoints & Region
                  </div>
                </div>
                <div className="p-5 space-y-5">
                  {/* Endpoints */}
                  <div>
                    <div className="text-xs font-semibold text-muted-foreground mb-3 flex items-center gap-1.5">
                      <div className="w-0.5 h-3 bg-muted-foreground/50 rounded-full"></div>
                      Endpoints
                    </div>
                    {requestMetrics.topEndpoints.length === 0 ? (
                      <div className="text-center py-4 text-muted-foreground text-xs">No data</div>
                    ) : (
                      <div className="space-y-3">
                        {requestMetrics.topEndpoints.map((item: any, idx: number) => (
                          <MetricBar key={idx} label={item.label} count={item.count} percent={item.percent} />
                        ))}
                      </div>
                    )}
                  </div>
                  {/* Region */}
                  <div>
                    <div className="text-xs font-semibold text-muted-foreground mb-3 flex items-center gap-1.5">
                      <div className="w-0.5 h-3 bg-muted-foreground/50 rounded-full"></div>
                      Region
                    </div>
                    {requestMetrics.topRegions.length === 0 ? (
                      <div className="text-center py-4 text-muted-foreground text-xs">No data</div>
                    ) : (
                      <div className="space-y-3">
                        {requestMetrics.topRegions.map((item: any, idx: number) => (
                          <MetricBar key={idx} label={item.label} count={item.count} percent={item.percent} />
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </GatewaySurfaceCard>
      </div>
    </>
  )
}

// Extracted row rendering component, memoized for performance
const RequestLogTableRow = React.memo(({
  item,
  virtualRow,
  isExpanded,
  onToggle
}: {
  item: ProcessedRequestLog
  virtualRow: any
  isExpanded: boolean
  onToggle: () => void
}) => {
  const hasDetails = !!(item.error || item.requestBody || item.responseBody)

  return (
    <div
      className={`flex flex-col text-sm border-b absolute top-0 left-0 w-full ${
        item.outcome === 'error' ? 'bg-red-50 dark:bg-red-950/20' : ''
      }`}
      style={{
        height: `${virtualRow.size}px`,
        transform: `translateY(${virtualRow.start}px)`,
      }}
    >
      <div
        className={`flex hover:bg-muted/30 transition-colors ${hasDetails ? 'cursor-pointer' : ''}`}
        onClick={hasDetails ? onToggle : undefined}
      >
      <div className="flex-shrink-0 w-[80px] p-3 font-mono text-xs text-muted-foreground">
        #{item.requestIndex ?? '-'}
      </div>
      <div className="flex-shrink-0 w-[140px] p-3">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-1.5">
            <Badge
              variant={item.outcome === 'success' ? 'default' : 'destructive'}
              className="text-xs"
            >
              {item.outcome || 'unknown'}
            </Badge>
            <Badge
              variant="outline"
              className={`text-xs ${item.statusCode >= 400 ? 'border-red-500 text-red-500' : ''}`}
            >
              {item.statusCode || 0}
            </Badge>
          </div>
          {item.stream && (
            <Badge variant="outline" className="text-xs border-blue-500 text-blue-500 w-fit">
              stream
            </Badge>
          )}
        </div>
      </div>
      <div className="flex-shrink-0 w-[120px] p-3">
        <span className="text-xs">{item.endpoint || '-'}</span>
      </div>
      <div className="flex-shrink-0 w-[160px] p-3">
        <div className="flex flex-col gap-0.5">
          <span className="text-xs font-medium">{item.model || 'Not recorded'}</span>
          <span className="text-xs text-muted-foreground">{item.region || '-'}</span>
        </div>
      </div>
      <div className="flex-shrink-0 w-[160px] p-3">
        {item.totalTokens > 0 ? (
          <div className="flex flex-col gap-0.5">
            <span className="text-xs font-mono">{item.inputTokens.toLocaleString()} → {item.outputTokens.toLocaleString()}</span>
            {item.hasCache && (
              <span className="text-xs text-green-600">
                ⚡ {item.cacheReadTokens > 0 ? `R ${item.cacheReadTokens.toLocaleString()}` : ''}{item.cacheReadTokens > 0 && item.cacheCreationTokens > 0 ? ' ' : ''}{item.cacheCreationTokens > 0 ? `W ${item.cacheCreationTokens.toLocaleString()}` : ''}
              </span>
            )}
          </div>
        ) : (
          <span className="text-xs text-muted-foreground">-</span>
        )}
      </div>
      <div className="flex-shrink-0 w-[180px] p-3">
        <span className="text-xs">
          {(() => {
            const source = item.upstreamSource || 'Unresolved'
            const parts = source.split(':')
            return parts.length > 1 ? parts[parts.length - 1] : source
          })()}
        </span>
      </div>
      <div className="flex-shrink-0 w-[100px] p-3">
        <span className="text-xs font-mono font-semibold">
          {formatGatewayRequestDuration(item.durationMs)}
        </span>
      </div>
      <div className="flex-shrink-0 w-[140px] p-3">
        <span className="text-xs text-muted-foreground">{item.occurredAt || '-'}</span>
      </div>
      <div className="flex-1 min-w-[120px] p-3">
        <span className="text-xs text-muted-foreground">{item.clientIp || '-'}</span>
      </div>
      </div>

      {/* Expanded details area */}
      {isExpanded && hasDetails && (
        <div className="px-3 pb-3 border-t bg-muted/10">
          {item.error && (
            <div className="mt-2">
              <div className="text-xs text-red-600 font-semibold mb-1">Error Details</div>
              <pre className="text-xs bg-muted p-2 rounded overflow-x-auto whitespace-pre-wrap break-words">
                {item.error}
              </pre>
            </div>
          )}
          {(item.requestBody || item.responseBody) && (
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-2 mt-2">
              {item.requestBody && (
                <div>
                  <div className="text-xs font-semibold mb-1">Request Body</div>
                  <pre className="text-xs bg-muted p-2 rounded overflow-x-auto whitespace-pre-wrap break-words max-h-40 overflow-y-auto">
                    {item.requestBody}
                  </pre>
                </div>
              )}
              {item.responseBody && (
                <div>
                  <div className="text-xs font-semibold mb-1">Response Body</div>
                  <pre className="text-xs bg-muted p-2 rounded overflow-x-auto whitespace-pre-wrap break-words max-h-40 overflow-y-auto">
                    {item.responseBody}
                  </pre>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
})

RequestLogTableRow.displayName = 'RequestLogTableRow'

function VirtualizedRequestLogTable({ filteredRequestLogs }: { filteredRequestLogs: RequestLog[] }) {
  const parentRef = useRef<HTMLDivElement>(null)
  const [expandedRows, setExpandedRows] = useState<Set<number>>(new Set())
  const [sortConfig, setSortConfig] = useState<{ key: keyof RequestLog | null; direction: 'asc' | 'desc' }>({
    key: null,
    direction: 'desc'
  })
  const [containerHeight, setContainerHeight] = useState(600)

  // Responsive height adjustment
  useEffect(() => {
    const handleResize = () => {
      const availableHeight = window.innerHeight - 500
      setContainerHeight(Math.max(400, Math.min(800, availableHeight)))
    }

    handleResize()
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  // Pre-compute row data to avoid recomputation on every render
  const processedLogs = useMemo<ProcessedRequestLog[]>(() => {
    let logs = filteredRequestLogs.map(item => {
      const inputTokens = item.inputTokens || 0
      const outputTokens = item.outputTokens || 0
      const cacheReadTokens = item.cacheReadInputTokens || 0
      const cacheCreationTokens = item.cacheCreationInputTokens || 0

      return {
        ...item,
        hasCache: cacheReadTokens > 0 || cacheCreationTokens > 0,
        totalTokens: inputTokens + outputTokens + cacheReadTokens + cacheCreationTokens,
        inputTokens,
        outputTokens,
        cacheReadTokens,
        cacheCreationTokens,
      }
    })

    // Apply sorting
    if (sortConfig.key) {
      logs.sort((a, b) => {
        const aVal = a[sortConfig.key!]
        const bVal = b[sortConfig.key!]

        if (aVal === bVal) return 0

        const comparison = aVal > bVal ? 1 : -1
        return sortConfig.direction === 'asc' ? comparison : -comparison
      })
    }

    return logs
  }, [filteredRequestLogs, sortConfig])

  // Toggle sorting
  const handleSort = useCallback((key: keyof RequestLog) => {
    setSortConfig(prev => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc'
    }))
  }, [])

  // Toggle row expanded state
  const toggleRow = useCallback((index: number) => {
    setExpandedRows(prev => {
      const newSet = new Set(prev)
      if (newSet.has(index)) {
        newSet.delete(index)
      } else {
        newSet.add(index)
      }
      return newSet
    })
  }, [])

  // Dynamic row height estimation (considers expanded state)
  const estimateSize = useCallback((index: number) => {
    const item = processedLogs[index]
    if (!item) return 80

    const isExpanded = expandedRows.has(index)
    const hasDetails = !!(item.error || item.requestBody || item.responseBody)

    // Base height
    let baseHeight = 80
    if (item.error) baseHeight = 100
    else if (item.stream) baseHeight = 90

    // Extra height for expanded state
    if (isExpanded && hasDetails) {
      let expandedHeight = 100
      if (item.error) expandedHeight += 80
      if (item.requestBody || item.responseBody) expandedHeight += 120
      return baseHeight + expandedHeight
    }

    return baseHeight
  }, [processedLogs, expandedRows])

  const rowVirtualizer = useVirtualizer({
    count: processedLogs.length,
    getScrollElement: () => parentRef.current,
    estimateSize,
    overscan: 5,
  })

  // Auto-scroll to top after filtering
  useEffect(() => {
    if (rowVirtualizer && processedLogs.length > 0) {
      rowVirtualizer.scrollToIndex(0, { align: 'start' })
    }
  }, [filteredRequestLogs.length, rowVirtualizer])

  const hasDetailedLogs = useMemo(
    () => filteredRequestLogs.some(item => item.error || item.requestBody || item.responseBody),
    [filteredRequestLogs]
  )

  return (
    <div className="border rounded-lg overflow-hidden">
      <div className="overflow-x-auto">
        <div className="min-w-[1200px]">
          {/* Table header */}
          <div className="bg-muted/50 border-b">
            <div className="flex text-sm">
              <div className="flex-shrink-0 w-[80px] p-3 font-semibold">#</div>
              <div
                className="flex-shrink-0 w-[140px] p-3 font-semibold cursor-pointer hover:bg-muted/30 transition-colors"
                onClick={() => handleSort('statusCode')}
              >
                Status {sortConfig.key === 'statusCode' && (sortConfig.direction === 'asc' ? '↑' : '↓')}
              </div>
              <div className="flex-shrink-0 w-[120px] p-3 font-semibold">Endpoint</div>
              <div
                className="flex-shrink-0 w-[160px] p-3 font-semibold cursor-pointer hover:bg-muted/30 transition-colors"
                onClick={() => handleSort('model')}
              >
                Model {sortConfig.key === 'model' && (sortConfig.direction === 'asc' ? '↑' : '↓')}
              </div>
              <div className="flex-shrink-0 w-[160px] p-3 font-semibold">Tokens</div>
              <div className="flex-shrink-0 w-[180px] p-3 font-semibold">Account</div>
              <div
                className="flex-shrink-0 w-[100px] p-3 font-semibold cursor-pointer hover:bg-muted/30 transition-colors"
                onClick={() => handleSort('durationMs')}
              >
                Duration {sortConfig.key === 'durationMs' && (sortConfig.direction === 'asc' ? '↑' : '↓')}
              </div>
              <div
                className="flex-shrink-0 w-[140px] p-3 font-semibold cursor-pointer hover:bg-muted/30 transition-colors"
                onClick={() => handleSort('occurredAt')}
              >
                Time {sortConfig.key === 'occurredAt' && (sortConfig.direction === 'asc' ? '↑' : '↓')}
              </div>
              <div className="flex-1 min-w-[120px] p-3 font-semibold">Client</div>
            </div>
          </div>

          {/* Virtualized table body */}
          <div
            ref={parentRef}
            className="overflow-auto"
            style={{ height: `${containerHeight}px` }}
          >
            <div
              style={{
                height: `${rowVirtualizer.getTotalSize()}px`,
                width: '100%',
                position: 'relative',
              }}
            >
              {rowVirtualizer.getVirtualItems().map((virtualRow) => (
                <RequestLogTableRow
                  key={virtualRow.key}
                  item={processedLogs[virtualRow.index]}
                  virtualRow={virtualRow}
                  isExpanded={expandedRows.has(virtualRow.index)}
                  onToggle={() => toggleRow(virtualRow.index)}
                />
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Expand details (optional) */}
      {hasDetailedLogs && (
        <div className="border-t bg-muted/20 p-3">
          <details>
            <summary className="cursor-pointer text-sm font-medium text-muted-foreground hover:text-foreground">
              View detailed logs (errors, request/response bodies)
            </summary>
            <div className="mt-3 space-y-3">
              {filteredRequestLogs.map((item, idx) => {
                if (!item.error && !item.requestBody && !item.responseBody) return null
                return (
                  <div key={`detail-${idx}`} className="border rounded-lg p-3 bg-background">
                    <div className="text-xs font-semibold mb-2">
                      #{item.requestIndex ?? '-'} - {item.occurredAt || '-'}
                    </div>
                    {item.error && (
                      <div className="mb-2">
                        <div className="text-xs text-red-600 font-semibold mb-1">Error Details</div>
                        <pre className="text-xs bg-muted p-2 rounded overflow-x-auto whitespace-pre-wrap break-words">
                          {item.error}
                        </pre>
                      </div>
                    )}
                    {(item.requestBody || item.responseBody) && (
                      <div className="grid grid-cols-1 xl:grid-cols-2 gap-2">
                        {item.requestBody && (
                          <div>
                            <div className="text-xs font-semibold mb-1">Request Body</div>
                            <pre className="text-xs bg-muted p-2 rounded overflow-x-auto whitespace-pre-wrap break-words max-h-40 overflow-y-auto">
                              {item.requestBody}
                            </pre>
                          </div>
                        )}
                        {item.responseBody && (
                          <div>
                            <div className="text-xs font-semibold mb-1">Response Body</div>
                            <pre className="text-xs bg-muted p-2 rounded overflow-x-auto whitespace-pre-wrap break-words max-h-40 overflow-y-auto">
                              {item.responseBody}
                            </pre>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </details>
        </div>
      )}
    </div>
  )
}

export default GatewayObservability

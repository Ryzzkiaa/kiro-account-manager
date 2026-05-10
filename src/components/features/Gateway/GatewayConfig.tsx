import { Server, Dice6, Plus, RotateCw, Scale, TrendingUp, Shuffle, Zap, Activity } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { GatewaySurfaceCard } from './GatewayShared'
import React from 'react'

interface GatewayConfigProps {
  colors: any;
  config: any;
  hasFieldErrors: boolean;
  hasUnsavedChanges: boolean;
  fieldErrors: Record<string, string>;
  setField: (key: string, value: any) => void;
  handleGenerateApiKey: () => void;
  securitySummary: any;
  routingSummary: any;
  accountOptions: any[];
  groupOptions: any[];
  actionSummary: any;
  ThemedAlert: React.ComponentType<any>;
  setConfig: React.Dispatch<React.SetStateAction<any>>;
  applyGatewayLocalOnlyChange: (config: any, checked: boolean, generator: () => string) => any;
  createGeneratedApiKey: () => string;
  handleSaveConfig: () => Promise<void>;
  handleAutoStartToggle: (checked: boolean) => Promise<void>;
}

function GatewayConfig({
  colors,
  config,
  hasFieldErrors,
  hasUnsavedChanges,
  fieldErrors,
  setField,
  handleGenerateApiKey,
  accountOptions,
  groupOptions,
  actionSummary,
  ThemedAlert,
  setConfig,
  applyGatewayLocalOnlyChange,
  createGeneratedApiKey,
  handleSaveConfig,
  handleAutoStartToggle}: GatewayConfigProps) {
  return (
    <div className="grid grid-cols-1 gap-4">
      <GatewaySurfaceCard colors={colors}>
        <div className="flex flex-col gap-3">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-2">
              <Server size={16} />
              <div className={`font-semibold text-foreground`}>Gateway Configuration</div>
            </div>
            <div className="flex items-center gap-2">
              {hasFieldErrors ? <Badge variant="destructive">Needs correction</Badge> : null}
              {hasUnsavedChanges ? <Badge variant="secondary">Unsaved changes</Badge> : <Badge variant="default">In sync</Badge>}
            </div>
          </div>

          <div className={`text-sm text-muted-foreground`}>
            Configure listen address, account routing, security policy, and other core parameters
          </div>

          <div className="flex flex-col gap-6 pt-2">
            {/* Network configuration */}
            <div className="space-y-3">
              <div className="text-sm font-medium text-foreground flex items-center gap-2">
                <div className="w-1 h-4 bg-primary rounded-full"></div>
                Network Configuration
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="flex flex-col gap-1.5">
                  <Label>Listen Address</Label>
                  <Input
                    value={config.host}
                    onChange={(e) => setField('host', e.target.value || '127.0.0.1')}
                    className={fieldErrors.host ? 'border-red-500' : ''}
                  />
                  {fieldErrors.host && <div className="text-xs text-red-500">{fieldErrors.host}</div>}
                </div>

                <div className="flex flex-col gap-1.5">
                  <Label>Port</Label>
                  <Input
                    type="number"
                    value={config.port}
                    min={1}
                    max={65535}
                    onChange={(e) => setField('port', Number(e.target.value) || 8765)}
                    className={fieldErrors.port ? 'border-red-500' : ''}
                  />
                  {fieldErrors.port && <div className="text-xs text-red-500">{fieldErrors.port}</div>}
                </div>

                <div className="flex flex-col gap-1.5">
                  <Label>Region</Label>
                  <Select value={config.region} onValueChange={(v) => setField('region', v || 'us-east-1')}>
                    <SelectTrigger className={fieldErrors.region ? 'border-red-500' : ''}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="us-east-1">us-east-1</SelectItem>
                      <SelectItem value="eu-central-1">eu-central-1</SelectItem>
                      <SelectItem value="us-west-2">us-west-2</SelectItem>
                      <SelectItem value="ap-northeast-1">ap-northeast-1</SelectItem>
                      <SelectItem value="ap-southeast-1">ap-southeast-1</SelectItem>
                      <SelectItem value="us-gov-west-1">us-gov-west-1</SelectItem>
                    </SelectContent>
                  </Select>
                  {fieldErrors.region && <div className="text-xs text-red-500">{fieldErrors.region}</div>}
                </div>
              </div>
            </div>

            {/* Client Authentication */}
            <div className="space-y-3">
              <div className="text-sm font-medium text-foreground flex items-center gap-2">
                <div className="w-1 h-4 bg-primary rounded-full"></div>
                Client Authentication
              </div>
              
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <Label>Client API Keys</Label>
                  <div className="flex gap-2">
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button 
                          size="sm" 
                          variant="outline" 
                          onClick={handleGenerateApiKey}
                          className="h-8 gap-1"
                        >
                          <Dice6 className="h-3.5 w-3.5" />
                          Generate
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>Randomly generate and add</TooltipContent>
                    </Tooltip>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button 
                          size="sm" 
                          variant="outline" 
                          onClick={() => {
                            const newKey = `sk-${Date.now()}`
                            setConfig((prev: any) => ({
                              ...prev,
                              clientApiKeysText: prev.clientApiKeysText ? `${prev.clientApiKeysText}\n${newKey}` : newKey
                            }))
                          }}
                          className="h-8 gap-1"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Add
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>Add a new key</TooltipContent>
                    </Tooltip>
                  </div>
                </div>

                {/* API Keys table */}
                <div className="border rounded-lg overflow-hidden">
                  <div className="bg-muted/50 border-b">
                    <div className="flex text-sm">
                      <div className="flex-shrink-0 w-[60px] p-3 font-semibold">#</div>
                      <div className="flex-1 p-3 font-semibold">API Key</div>
                      <div className="flex-shrink-0 w-[100px] p-3 font-semibold text-center">Enabled</div>
                      <div className="flex-shrink-0 w-[80px] p-3 font-semibold">Action</div>
                    </div>
                  </div>
                  
                  <div className="max-h-[240px] overflow-y-auto">
                    {(() => {
                      const rawKeys = (config.clientApiKeysText || '')
                        .split(/[\n,]+/)
                        .map((k: string) => k.trim())
                        .filter(Boolean)
                      
                      if (rawKeys.length === 0) {
                        return (
                          <div className="p-6 text-center text-sm text-muted-foreground">
                            No API keys yet. Click "Generate" or "Add" to create one.
                          </div>
                        )
                      }

                      // Parse each key's enabled state (#disabled# prefix marks disabled keys)
                      const keys = rawKeys.map((rawKey: string) => {
                        const isDisabled = rawKey.startsWith('#disabled#')
                        const key = isDisabled ? rawKey.substring(10) : rawKey
                        return { key, enabled: !isDisabled }
                      })

                      return keys.map((item: { key: string; enabled: boolean }, idx: number) => (
                        <div key={idx} className="flex text-sm border-b last:border-b-0 hover:bg-muted/30 transition-colors">
                          <div className="flex-shrink-0 w-[60px] p-3 font-mono text-xs text-muted-foreground flex items-center">
                            {idx + 1}
                          </div>
                          <div className="flex-1 p-3">
                            <Input
                              value={item.key}
                              onChange={(e) => {
                                const newKeys = [...keys]
                                newKeys[idx] = { ...newKeys[idx], key: e.target.value }
                                const newRawKeys = newKeys.map(k => k.enabled ? k.key : `#disabled#${k.key}`)
                                setConfig((prev: any) => ({
                                  ...prev,
                                  clientApiKeysText: newRawKeys.join('\n'),
                                  apiKey: newKeys.find(k => k.enabled)?.key || newKeys[0]?.key || ''
                                }))
                              }}
                              className="h-8 font-mono text-xs"
                              placeholder="sk-..."
                              disabled={!item.enabled}
                            />
                          </div>
                          <div className="flex-shrink-0 w-[100px] p-3 flex items-center justify-center">
                            <Switch
                              checked={item.enabled}
                              onCheckedChange={(checked) => {
                                const newKeys = [...keys]
                                newKeys[idx] = { ...newKeys[idx], enabled: checked }
                                const newRawKeys = newKeys.map(k => k.enabled ? k.key : `#disabled#${k.key}`)
                                setConfig((prev: any) => ({
                                  ...prev,
                                  clientApiKeysText: newRawKeys.join('\n'),
                                  apiKey: newKeys.find(k => k.enabled)?.key || newKeys[0]?.key || ''
                                }))
                              }}
                            />
                          </div>
                          <div className="flex-shrink-0 w-[80px] p-3 flex items-center">
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => {
                                const newKeys = keys.filter((_: any, i: number) => i !== idx)
                                const newRawKeys = newKeys.map(k => k.enabled ? k.key : `#disabled#${k.key}`)
                                setConfig((prev: any) => ({
                                  ...prev,
                                  clientApiKeysText: newRawKeys.join('\n'),
                                  apiKey: newKeys.find(k => k.enabled)?.key || newKeys[0]?.key || ''
                                }))
                              }}
                              className="h-7 text-xs text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/20"
                            >
                              Delete
                            </Button>
                          </div>
                        </div>
                      ))
                    })()}
                  </div>
                </div>
                
                {fieldErrors.clientApiKeysText && (
                  <div className="text-xs text-red-500">{fieldErrors.clientApiKeysText}</div>
                )}
                
                <div className="text-xs text-muted-foreground">
                  Clients can authenticate with any enabled key; disabled keys are not used.
                </div>
              </div>
            </div>

            {/* Account routing */}
            <div className="space-y-3">
              <div className="text-sm font-medium text-foreground flex items-center gap-2">
                <div className="w-1 h-4 bg-primary rounded-full"></div>
                Account Routing
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <Label>Account Source</Label>
                  <Select value={config.accountMode} onValueChange={(v) => setField('accountMode', v || 'single')}>
                    <SelectTrigger className={fieldErrors.accountMode ? 'border-red-500' : ''}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="single">Single specific account</SelectItem>
                      <SelectItem value="group">Group-based pool</SelectItem>
                      <SelectItem value="pool">Account manager pool (Recommended)</SelectItem>
                    </SelectContent>
                  </Select>
                  {fieldErrors.accountMode && <div className="text-xs text-red-500">{fieldErrors.accountMode}</div>}
                  <div className="text-xs text-muted-foreground">
                    {config.accountMode === 'single' && 'Always use a single fixed account'}
                    {config.accountMode === 'group' && 'Use accounts from the specified group'}
                    {config.accountMode === 'pool' && 'Use every available account to maximize utilization'}
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <Label>Routing Strategy</Label>
                  <Select value={config.strategy} onValueChange={(v) => setField('strategy', v || 'round_robin')}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="round_robin">
                        <div className="flex items-center gap-2">
                          <RotateCw size={14} />
                          <span>Round Robin</span>
                        </div>
                      </SelectItem>
                      <SelectItem value="balanced">
                        <div className="flex items-center gap-2">
                          <Scale size={14} />
                          <span>Balanced Usage</span>
                        </div>
                      </SelectItem>
                      <SelectItem value="most_quota">
                        <div className="flex items-center gap-2">
                          <TrendingUp size={14} />
                          <span>Most Remaining Quota</span>
                        </div>
                      </SelectItem>
                      <SelectItem value="random">
                        <div className="flex items-center gap-2">
                          <Shuffle size={14} />
                          <span>Random</span>
                        </div>
                      </SelectItem>
                      <SelectItem value="weighted_random">
                        <div className="flex items-center gap-2">
                          <Zap size={14} />
                          <span>Weighted Random</span>
                        </div>
                      </SelectItem>
                      <SelectItem value="least_connections">
                        <div className="flex items-center gap-2">
                          <Activity size={14} />
                          <span>Least Connections</span>
                        </div>
                      </SelectItem>
                    </SelectContent>
                  </Select>
                  <div className="text-xs text-muted-foreground">
                    {config.strategy === 'balanced' && 'Prefer the account with the fewest successful calls'}
                    {config.strategy === 'round_robin' && 'Cycle through accounts in order'}
                    {config.strategy === 'most_quota' && 'Prefer the account with the most remaining quota'}
                    {config.strategy === 'random' && 'Pick an account at random'}
                    {config.strategy === 'weighted_random' && 'Weighted random based on health score'}
                    {config.strategy === 'least_connections' && 'Prefer the account with the fewest active connections'}
                  </div>
                </div>
              </div>

              {config.accountMode === 'single' && (
                <div className="flex flex-col gap-1.5">
                  <Label>Specific Account</Label>
                  <Select value={config.accountId} onValueChange={(v) => setField('accountId', v)}>
                    <SelectTrigger className={fieldErrors.accountId ? 'border-red-500' : ''}>
                      <SelectValue placeholder="Select an account" />
                    </SelectTrigger>
                    <SelectContent>
                      {accountOptions.map(opt => (
                        <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {fieldErrors.accountId && <div className="text-xs text-red-500">{fieldErrors.accountId}</div>}
                </div>
              )}

              {config.accountMode === 'group' && (
                <div className="flex flex-col gap-1.5">
                  <Label>Account Group</Label>
                  <Select value={config.groupId} onValueChange={(v) => setField('groupId', v)}>
                    <SelectTrigger className={fieldErrors.groupId ? 'border-red-500' : ''}>
                      <SelectValue placeholder="Select a group" />
                    </SelectTrigger>
                    <SelectContent>
                      {groupOptions.map(opt => (
                        <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {fieldErrors.groupId && <div className="text-xs text-red-500">{fieldErrors.groupId}</div>}
                </div>
              )}
            </div>

            {/* Security & Access */}
            <div className="space-y-3">
              <div className="text-sm font-medium text-foreground flex items-center gap-2">
                <div className="w-1 h-4 bg-primary rounded-full"></div>
                Security & Access
              </div>
              <div className="space-y-3">
                <div className="flex items-center justify-between p-3 rounded-lg border border-border bg-muted/30">
                  <div className="flex flex-col gap-1">
                    <Label>Local-only Access (Recommended)</Label>
                    <div className="text-xs text-muted-foreground">When enabled, only 127.0.0.1/::1 is allowed; other LAN devices are rejected.</div>
                  </div>
                  <Switch
                    checked={!!config.localOnly}
                    onCheckedChange={(checked) => {
                      setConfig((prev: any) => applyGatewayLocalOnlyChange(prev, checked, createGeneratedApiKey))
                    }}
                  />
                </div>

                {!config.localOnly && (
                  <div className="flex flex-col gap-1.5">
                    <Label>IP Allowlist (Allow Remote Access)</Label>
                    <div className="text-xs text-muted-foreground">Allow other LAN devices. Supports single IPs or CIDR, one per line or comma-separated.</div>
                    <Textarea
                      placeholder={'192.168.1.10\n10.0.0.0/24'}
                      rows={2}
                      value={config.allowedIpsText}
                      onChange={(e) => setField('allowedIpsText', e.target.value)}
                      className={fieldErrors.allowedIpsText ? 'border-red-500' : ''}
                    />
                    {fieldErrors.allowedIpsText && <div className="text-xs text-red-500">{fieldErrors.allowedIpsText}</div>}
                  </div>
                )}
              </div>
            </div>

            {/* Advanced options */}
            <div className="space-y-3">
              <div className="text-sm font-medium text-foreground flex items-center gap-2">
                <div className="w-1 h-4 bg-primary rounded-full"></div>
                Advanced Options
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="flex flex-col gap-1.5">
                  <Label>Switch Threshold (%)</Label>
                  <Input
                    type="number"
                    value={config.threshold}
                    min={1}
                    max={100}
                    onChange={(e) => setField('threshold', Number(e.target.value) || 90)}
                  />
                  <div className="text-xs text-muted-foreground">Switch when account usage reaches this value</div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <Label>Log Level</Label>
                  <Select value={config.logLevel} onValueChange={(v) => setField('logLevel', v || 'debug')}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="debug">debug</SelectItem>
                      <SelectItem value="info">info</SelectItem>
                      <SelectItem value="warn">warn</SelectItem>
                      <SelectItem value="error">error</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex items-center justify-between p-3 rounded-lg border border-border bg-muted/30">
                  <div className="flex flex-col gap-1">
                    <Label>Auto Start</Label>
                    <div className="text-xs text-muted-foreground">Starts the proxy immediately and on app launch</div>
                  </div>
                  <Switch
                    checked={!!config.enabled}
                    onCheckedChange={handleAutoStartToggle}
                  />
                </div>
              </div>
            </div>
          </div>

          {hasFieldErrors ? (
            <ThemedAlert color="red" variant="light" title="Fix before saving" colors={colors}>
              <div className={`text-sm text-muted-foreground`}>
                {Object.values(fieldErrors).join('; ')}
              </div>
            </ThemedAlert>
          ) : (
            <ThemedAlert
              color={actionSummary.tone}
              variant="light"
              colors={colors}
              title={actionSummary.title}
            >
              <div className={`text-sm text-muted-foreground`}>
                {actionSummary.description}
              </div>
            </ThemedAlert>
          )}
        </div>
      </GatewaySurfaceCard>
    </div>
  )
}

export default GatewayConfig

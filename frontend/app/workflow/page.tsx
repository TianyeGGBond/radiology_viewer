'use client'

import { useState, useEffect, useCallback } from 'react'
import { Plus, Trash2, Play, Pause, RotateCcw, ArrowRight, Settings } from 'lucide-react'

interface WorkflowNode {
  id: string
  type: string
  name: string
  position: { x: number; y: number }
  parameters: Record<string, any>
  status: 'pending' | 'running' | 'completed' | 'failed'
}

interface WorkflowEdge {
  id: string
  source: string
  target: string
}

interface Workflow {
  id: string
  name: string
  nodes: WorkflowNode[]
  edges: WorkflowEdge[]
  status: 'draft' | 'running' | 'completed' | 'failed'
}

const AVAILABLE_NODES = [
  { type: 'gaussian_blur', name: 'Gaussian Blur', icon: '🔵' },
  { type: 'resize', name: 'Resize', icon: '📏' },
  { type: 'segmentation', name: 'Segmentation', icon: '🎯' },
  { type: 'edge_detection', name: 'Edge Detection', icon: '📐' },
  { type: 'histogram_equalization', name: 'Histogram Equalization', icon: '📊' },
  { type: 'noise_reduction', name: 'Noise Reduction', icon: '🔇' },
]

export default function WorkflowBuilder() {
  const [workflows, setWorkflows] = useState<Workflow[]>([])
  const [currentWorkflow, setCurrentWorkflow] = useState<Workflow | null>(null)
  const [selectedNode, setSelectedNode] = useState<WorkflowNode | null>(null)
  const [isExecuting, setIsExecuting] = useState(false)

  useEffect(() => {
    // Load saved workflows from localStorage
    const saved = localStorage.getItem('radiology_workflows')
    if (saved) {
      setWorkflows(JSON.parse(saved))
    }
  }, [])

  const saveWorkflows = useCallback((newWorkflows: Workflow[]) => {
    setWorkflows(newWorkflows)
    localStorage.setItem('radiology_workflows', JSON.stringify(newWorkflows))
  }, [])

  const createNewWorkflow = () => {
    const newWorkflow: Workflow = {
      id: `workflow_${Date.now()}`,
      name: `Workflow ${workflows.length + 1}`,
      nodes: [],
      edges: [],
      status: 'draft'
    }
    setCurrentWorkflow(newWorkflow)
  }

  const addNode = (nodeType: string) => {
    if (!currentWorkflow) return

    const newNode: WorkflowNode = {
      id: `node_${Date.now()}`,
      type: nodeType,
      name: AVAILABLE_NODES.find(n => n.type === nodeType)?.name || nodeType,
      position: { x: Math.random() * 400 + 100, y: Math.random() * 300 + 100 },
      parameters: {},
      status: 'pending'
    }

    const updatedWorkflow = {
      ...currentWorkflow,
      nodes: [...currentWorkflow.nodes, newNode]
    }
    setCurrentWorkflow(updatedWorkflow)
  }

  const deleteNode = (nodeId: string) => {
    if (!currentWorkflow) return

    const updatedWorkflow = {
      ...currentWorkflow,
      nodes: currentWorkflow.nodes.filter(n => n.id !== nodeId),
      edges: currentWorkflow.edges.filter(e => e.source !== nodeId && e.target !== nodeId)
    }
    setCurrentWorkflow(updatedWorkflow)
  }

  const addEdge = (sourceId: string, targetId: string) => {
    if (!currentWorkflow) return

    const newEdge: WorkflowEdge = {
      id: `edge_${Date.now()}`,
      source: sourceId,
      target: targetId
    }

    const updatedWorkflow = {
      ...currentWorkflow,
      edges: [...currentWorkflow.edges, newEdge]
    }
    setCurrentWorkflow(updatedWorkflow)
  }

  const executeWorkflow = async () => {
    if (!currentWorkflow || currentWorkflow.nodes.length === 0) return

    setIsExecuting(true)
    setCurrentWorkflow(prev => prev ? { ...prev, status: 'running' } : null)

    try {
      // Simulate workflow execution
      for (const node of currentWorkflow.nodes) {
        setCurrentWorkflow(prev => {
          if (!prev) return null
          return {
            ...prev,
            nodes: prev.nodes.map(n => 
              n.id === node.id ? { ...n, status: 'running' } : n
            )
          }
        })

        // Simulate processing time
        await new Promise(resolve => setTimeout(resolve, 2000))

        setCurrentWorkflow(prev => {
          if (!prev) return null
          return {
            ...prev,
            nodes: prev.nodes.map(n => 
              n.id === node.id ? { ...n, status: 'completed' } : n
            )
          }
        })
      }

      setCurrentWorkflow(prev => prev ? { ...prev, status: 'completed' } : null)
    } catch (error) {
      setCurrentWorkflow(prev => prev ? { ...prev, status: 'failed' } : null)
    } finally {
      setIsExecuting(false)
    }
  }

  const getNodeIcon = (nodeType: string) => {
    return AVAILABLE_NODES.find(n => n.type === nodeType)?.icon || '⚙️'
  }

  const getNodeColor = (status: string) => {
    switch (status) {
      case 'running': return 'border-blue-500 bg-blue-50'
      case 'completed': return 'border-green-500 bg-green-50'
      case 'failed': return 'border-red-500 bg-red-50'
      default: return 'border-gray-300 bg-white'
    }
  }

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Navigation Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <h1 className="text-xl font-semibold text-gray-900">
                Radiology Image Viewer
              </h1>
            </div>
            <div className="flex items-center space-x-8">
              <nav className="flex space-x-8">
                <a
                  href="/"
                  className="px-3 py-2 rounded-md text-sm font-medium text-gray-500 hover:text-gray-700 transition-colors"
                >
                  Home
                </a>
                <a
                  href="/dashboard"
                  className="px-3 py-2 rounded-md text-sm font-medium text-gray-500 hover:text-gray-700 transition-colors"
                >
                  Dashboard
                </a>
                <a
                  href="/workflow"
                  className="px-3 py-2 rounded-md text-sm font-medium bg-blue-100 text-blue-700"
                >
                  DAG Workflow
                </a>
              </nav>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">DAG Workflow Builder</h1>
          <p className="text-gray-600 mt-2">Create and execute image processing pipelines</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Node Palette */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Processing Nodes</h3>
              <div className="space-y-2">
                {AVAILABLE_NODES.map((node) => (
                  <button
                    key={node.type}
                    onClick={() => addNode(node.type)}
                    className="w-full flex items-center space-x-3 p-3 text-left border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    <span className="text-2xl">{node.icon}</span>
                    <div>
                      <p className="font-medium text-gray-900">{node.name}</p>
                      <p className="text-sm text-gray-500">{node.type}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Workflow Canvas */}
          <div className="lg:col-span-3">
            <div className="bg-white rounded-lg shadow">
              <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-medium text-gray-900">
                    {currentWorkflow?.name || 'No Workflow Selected'}
                  </h3>
                  <p className="text-sm text-gray-500">
                    {currentWorkflow?.nodes.length || 0} nodes, {currentWorkflow?.edges.length || 0} connections
                  </p>
                </div>
                <div className="flex space-x-2">
                  <button
                    onClick={createNewWorkflow}
                    className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    New Workflow
                  </button>
                  <button
                    onClick={executeWorkflow}
                    disabled={!currentWorkflow || isExecuting}
                    className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:bg-gray-400 transition-colors"
                  >
                    <Play className="h-4 w-4 mr-2" />
                    {isExecuting ? 'Executing...' : 'Execute'}
                  </button>
                </div>
              </div>

              <div className="p-6">
                {currentWorkflow ? (
                  <div className="relative min-h-96 bg-gray-50 rounded-lg">
                    {/* Workflow Nodes */}
                    {currentWorkflow.nodes.map((node) => (
                      <div
                        key={node.id}
                        className={`absolute border-2 rounded-lg p-4 cursor-pointer min-w-32 ${getNodeColor(node.status)}`}
                        style={{
                          left: node.position.x,
                          top: node.position.y,
                        }}
                        onClick={() => setSelectedNode(node)}
                      >
                        <div className="flex items-center space-x-2 mb-2">
                          <span className="text-lg">{getNodeIcon(node.type)}</span>
                          <span className="font-medium text-sm">{node.name}</span>
                        </div>
                        <div className="text-xs text-gray-500 capitalize">{node.status}</div>
                        <button
                          onClick={(e) => {
                            e.stopPropagation()
                            deleteNode(node.id)
                          }}
                          className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center text-xs hover:bg-red-600"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    ))}

                    {/* Workflow Edges */}
                    {currentWorkflow.edges.map((edge) => {
                      const sourceNode = currentWorkflow.nodes.find(n => n.id === edge.source)
                      const targetNode = currentWorkflow.nodes.find(n => n.id === edge.target)
                      
                      if (!sourceNode || !targetNode) return null

                      return (
                        <svg
                          key={edge.id}
                          className="absolute inset-0 pointer-events-none"
                          style={{ zIndex: 1 }}
                        >
                          <line
                            x1={sourceNode.position.x + 64}
                            y1={sourceNode.position.y + 32}
                            x2={targetNode.position.x + 64}
                            y2={targetNode.position.y + 32}
                            stroke="#6B7280"
                            strokeWidth="2"
                            markerEnd="url(#arrowhead)"
                          />
                        </svg>
                      )
                    })}

                    {currentWorkflow.nodes.length === 0 && (
                      <div className="flex items-center justify-center h-96 text-gray-500">
                        <div className="text-center">
                          <Settings className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                          <p>Add nodes from the palette to build your workflow</p>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="flex items-center justify-center h-96 text-gray-500">
                    <div className="text-center">
                      <Plus className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                      <p>Create a new workflow to get started</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Node Properties Panel */}
        {selectedNode && (
          <div className="mt-6 bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Node Properties</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Node Type</label>
                <p className="text-sm text-gray-900">{selectedNode.type}</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Status</label>
                <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${
                  selectedNode.status === 'completed' ? 'bg-green-100 text-green-800' :
                  selectedNode.status === 'running' ? 'bg-blue-100 text-blue-800' :
                  selectedNode.status === 'failed' ? 'bg-red-100 text-red-800' :
                  'bg-yellow-100 text-yellow-800'
                }`}>
                  {selectedNode.status}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

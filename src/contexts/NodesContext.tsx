import { useContext, createContext, useEffect, useState, useMemo, ReactNode, useCallback } from "react";

import { type Node } from '../types/Node.ts';

import { formatError } from '../util/errorResponse/errorResponse.js';
import { validateText } from '../util/validation/validation.js';
import nestNodes from "../api/services/storage.ts";

import { useAuth } from './AuthContext.tsx';
import firestoreService from "../api/services/firestoreService.ts";
import localStorageService from "../api/services/localStorageService.ts";

type ActionError = {
    message: string,
    code?: string,
}

type CreateNodeResult = {
    error?: ActionError;
    id?: string;
};

type NodesContextValue = {
    nodes: Node[];
    flatNodes: Node[];
    setFlatNodes: React.Dispatch<React.SetStateAction<Node[]>>;

    nodesLoading: boolean;
    setNodesLoading: React.Dispatch<React.SetStateAction<boolean>>;

    refreshNodes: () => void;

    sortMode: string;
    setSortMode: React.Dispatch<React.SetStateAction<string>>;

    handleCreateNode: (text: string, visibility: boolean) => Promise<CreateNodeResult>;
    handleCreateChildNode: (text: string, parentId: string, type: Node["type"]) => Promise<CreateNodeResult>;
    //todo: handle failures of optimistic updates somehow, like a rollback,
    // because they return a result payload with a message; do something with it

    //!window.confirm results are always silently undefined thru no fault of the code
    // success also = undefined
    handleArchiveNode: (nodeId: string) => Promise<ActionError | undefined>;
    handleRestoreNode: (nodeId: string) => Promise<ActionError | undefined>;
    handleEditNodeText: (nodeId: string, newText: string) => Promise<ActionError | undefined>;
    handleEditNodeUrl: (nodeId: string, newText: string) => Promise<ActionError | undefined>;
    handlePin: (nodeId: string) => Promise<ActionError | undefined>;
    handleVisibilityChange: (nodeId: string) => Promise<ActionError | undefined>;
    handleDeleteNode: (nodeId: string) => Promise<ActionError | undefined>;

    handleToggleChildNode: (nodeId: string) => Promise<ActionError | undefined>;
    handleResetTasks: (parentId: string) => Promise<ActionError | undefined>

    handlePromoteTodo: (nodeId: string) => Promise<ActionError | undefined>;
};

type NodesProviderProps = {
    children: ReactNode;
};

export const NodesContext = createContext<NodesContextValue | null>(null);

export function NodesProvider({ children }: NodesProviderProps) {
    const [flatNodes, setFlatNodes] = useState<Node[]>([]);
    const nodes = useMemo(() => {
        return nestNodes(flatNodes);
    }, [flatNodes]);

    const { user, authReady } = useAuth();

    const nodeService = user?.uid === "guest"
        ? localStorageService
        : firestoreService

    const [sortMode, setSortMode] = useState(() => {
        return localStorage.getItem("sortmode") || "createdAt";
    });

    useEffect(() => {
        localStorage.setItem("sortmode", sortMode);
    }, [sortMode]);

    const [loadedUserId, setLoadedUserId] = useState<string | null>(null);

    const [nodesLoading, setNodesLoading] = useState(!authReady || (!!user && loadedUserId !== user.uid));
    const isNodesLoading = !authReady || (!!user && nodesLoading);

    const [refreshKey, setRefreshKey] = useState(0);

    const refreshNodes = useCallback(() => {
        setNodesLoading(false);
        setRefreshKey(prev => prev + 1);
    }, [])

    useEffect(() => {
        if (!authReady || !user) return;

        let cancelled = false;

        nodeService.nodes.getNodes(user.uid)
            .then((nodes: Node[]) => {
                if (!cancelled) {
                    setFlatNodes(nodes);
                    setLoadedUserId(user.uid);
                    setNodesLoading(false);
                }
            })
            .catch(error => {
                console.error("Failed to fetch nodes:", error);
            });

        return () => {
            cancelled = true;
        };
    }, [user, authReady, nodeService, refreshKey]);

    async function handleCreateNode(text: string, visibility: boolean) {
        if (!user) {
            return {
                error: {
                    message: "authentication error"
                }
            };
        }

        const result = validateText(text);

        if (!result.valid) {
            return {
                error: {
                    message: result.error
                }
            };
        }

        try {
            const roots = flatNodes.filter(n => n.parentId === null);
            const order = roots.length;

            const id = await nodeService.nodes.createNode(user.uid, {
                type: "page",
                text: result.value,
                isPublic: visibility,
                order,
            });

            setFlatNodes(prev => [
                ...prev,
                {
                    id,
                    type: "page",
                    text: result.value,
                    parentId: null,
                    ownerId: user.uid,
                    isPublic: visibility,
                    pinned: false,
                    archived: false,
                    completed: false,
                    order,
                    createdAt: Date.now(),
                    updatedAt: Date.now(),
                }
            ]);

            console.log("created node: ", text);
            console.log("created node with visibility: " + visibility);

            return { id };
        } catch (error) {
            return {
                error: formatError(error, "Failed to create node", "createNode")
            }
        }
    }

    async function handleCreateChildNode(text: string, parentId: string, type: Node["type"]) {
        if (!user) {
            return {
                error: {
                    message: "authentication error"
                }
            };
        }

        if (!parentId) {
            return {
                error: {
                    message: "missing parentId"
                }
            };
        }

        const result = validateText(text);

        if (!result.valid) {
            return {
                error: {
                    message: result.error
                }
            };
        }

        try {
            const siblings = flatNodes.filter(n => n.parentId === parentId);
            const order = siblings.length;

            const id = await nodeService.nodes.createNode(user.uid, {
                parentId,
                type,
                text: result.value,
                order,
            });

            setFlatNodes(prev => [
                ...prev,
                {
                    parentId,
                    order,
                    type,
                    text: result.value,
                    isPublic: false,
                    ownerId: user.uid,
                    completed: false,
                    id: id,
                    items: [],
                    createdAt: Date.now(),
                    updatedAt: Date.now(),
                    pinned: false,
                    archived: false,
                }
            ]);

            console.log("created node: ", text);

            return { id };
        } catch (error) {
            return {
                error: formatError(error, "Failed to create node", "createChildNode")
            }
        }
    }

    async function handleArchiveNode(nodeId: string) {
        const confirmed = window.confirm("Archive this list?");

        if (!confirmed) {
            return;
        }

        if (!nodeId) {
            return {
                success: false,
                message: "Missing nodeId"
            };
        }

        setFlatNodes(prev =>
            prev.map(node =>
                node.id === nodeId
                    ? { ...node, archived: true, updatedAt: Date.now() }
                    : node
            )
        );

        nodeService.nodes.updateNodeOptimistic(nodeId, { archived: true })
    }
    async function handleRestoreNode(nodeId: string) {
        const confirmed = window.confirm("Restore this list?");

        if (!confirmed) {
            return;
        }

        if (!nodeId) {
            return {
                success: false,
                message: "Missing nodeId"
            };
        }

        setFlatNodes(prev =>
            prev.map(node =>
                node.id === nodeId
                    ? { ...node, archived: false, updatedAt: Date.now() }
                    : node
            )
        );

        nodeService.nodes.updateNodeOptimistic(nodeId, { archived: false })
    }
    async function handleEditNodeText(nodeId: string, newText: string) {
        console.log("received: " + newText);

        if (!nodeId) {
            return {
                success: false,
                message: "Missing nodeId"
            };
        }

        const result = validateText(newText);

        if (!result.valid) {
            return {
                success: false,
                message: result.error
            };
        }

        try {
            await nodeService.nodes.updateNode(nodeId, { text: result.value })

            setFlatNodes(prev =>
                prev.map(node =>
                    node.id === nodeId
                        ? { ...node, text: result.value, updatedAt: Date.now() }
                        : node
                )
            );

            return undefined;
        } catch (error) {
            return formatError(error, "Failed to edit title", "editNodeTitle");
        }

    }
    async function handleEditNodeUrl(nodeId: string, newUrl: string){
        console.log("received: " + newUrl);

        if (!nodeId) {
            return {
                success: false,
                message: "Missing nodeId"
            };
        }

        const result = validateText(newUrl);

        if (!result.valid) {
            return {
                success: false,
                message: result.error
            };
        }

        try {
            await nodeService.nodes.updateNode(nodeId, { url: result.value })

            setFlatNodes(prev =>
                prev.map(node =>
                    node.id === nodeId
                        ? { ...node, url: result.value, updatedAt: Date.now() }
                        : node
                )
            );

            return undefined;
        } catch (error) {
            return formatError(error, "Failed to edit url", "editNodeUrl");
        }

    }
    async function handlePin(nodeId: string) {
        console.log("pinned: " + nodeId);

        if (!nodeId) {
            return {
                success: false,
                message: "Missing nodeId"
            };
        }

        const targetNode = nodes.find(node => node.id === nodeId);

        if (!targetNode) {
            return {
                success: false,
                message: "Something went wrong"
            }
        };

        const newPinned = !targetNode.pinned;

        setFlatNodes(prev =>
            prev.map(node =>
                node.id === nodeId
                    ? { ...node, pinned: newPinned, updatedAt: Date.now() }
                    : node
            )
        );

        nodeService.nodes.updateNodeOptimistic(nodeId, { pinned: newPinned });
    }
    async function handleVisibilityChange(nodeId: string) {
        console.log("new visibility on node: " + nodeId);

        if (user?.uid === "guest") {
            await nodeService.nodes.updateNode(nodeId, { isPublic: false });

            return {
                success: false,
                message: "Unavailable in guest mode"
            }
        }

        if (!nodeId) {
            return {
                success: false,
                message: "Missing nodeId"
            };
        }

        const targetNode = flatNodes.find(node => node.id === nodeId);

        if (!targetNode) {
            return {
                success: false,
                message: "Something went wrong"
            }
        };

        const newVisibility = !targetNode.isPublic;

        try {
            await nodeService.nodes.updateNode(nodeId, { isPublic: newVisibility });

            setFlatNodes(prev =>
                prev.map(node =>
                    node.id === nodeId
                        ? { ...node, isPublic: newVisibility, updatedAt: Date.now() }
                        : node
                )
            );

            return undefined;
        } catch (error) {
            return formatError(error, "Failed to change visibility", "VisibilityChange");
        }

    }

    async function handleDeleteNode(nodeId: string) {
        const confirmed = window.confirm("Delete this node?");

        if (!confirmed) {
            return;
        }

        if (!nodeId) {
            return {
                success: false,
                message: "Missing nodeId"
            };
        }

        try {
            if (!user) {
                return formatError("", "Failed to delete node", "deleteNode");
            }

            await nodeService.nodes.deleteNode(nodeId, user.uid);

            const updatedState = flatNodes.filter(node => node.id !== nodeId);
            //todo: leaves behind orphaned ghost nodes that don't display but are in state
            // might break export/imports and other side actions that involve bulk operations

            setFlatNodes(updatedState);

            return undefined;

        } catch (error) {
            return formatError(error, "Failed to delete node", "deleteNode");
        }
    }

    async function handleToggleChildNode(nodeId: string) {
        console.log(nodeId);

        if (!nodeId) {
            return {
                success: false,
                message: "Missing nodeId"
            };
        }

        const item = flatNodes.find(i => i.id === nodeId);

        if (!item) {
            return {
                success: false,
                message: "Missing nodeId"
            };
        }

        const newCompleted = !item.completed;
        console.log("old: " + item.completed)
        console.log("new: " + newCompleted)

        setFlatNodes(prev =>
            prev.map(node =>
                node.id === nodeId
                    ? { ...node, completed: newCompleted, updatedAt: Date.now() }
                    : node
            )
        );

        nodeService.nodes.updateNodeOptimistic(nodeId, {
            completed: newCompleted
        });

        return undefined;
    }
    async function handleResetTasks(parentId: string) {
        if (!parentId) {
            return {
                success: false,
                message: "Missing parentId"
            };
        }

        const completedTasks = flatNodes.filter(node => node.parentId === parentId && node.completed === true);
        const completedTasksIds = new Set(completedTasks.map(node => node.id));

        if (completedTasksIds.size <= 0) {
            return;
        }

        try {
            if (!user) {
                return formatError("", "Failed to reset tasks", "ResetTasks");
            }

            await nodeService.nodes.resetTasks(completedTasksIds);

            setFlatNodes(prev =>
                prev.map(node =>
                    completedTasksIds.has(node.id)
                        ? {
                            ...node,
                            completed: false,
                            updatedAt: Date.now()
                        }
                        : node
                )
            );

        } catch (error) {
            return formatError(error, "Failed to reset list", "resetTasks");
        }

    }

    async function handlePromoteTodo(nodeId: string) {
        if (!nodeId) {
            return {
                success: false,
                message: "Missing nodeId"
            };
        }

        try {
            await nodeService.nodes.updateNode(nodeId, { type: "page" })

            setFlatNodes(prev =>
                prev.map(node =>
                    node.id === nodeId
                        ? { ...node, type: "page", updatedAt: Date.now() }
                        : node
                )
            );

            return undefined;
        } catch (error) {
            return formatError(error, "Failed to promote todo", "PromoteTodo");
        }
    }


    return (
        <NodesContext.Provider
            value={{
                nodes, flatNodes, setFlatNodes,

                nodesLoading: isNodesLoading, setNodesLoading,
                refreshNodes,

                sortMode, setSortMode,

                handleCreateNode,

                handleCreateChildNode,

                handleArchiveNode,
                handleRestoreNode,
                handleEditNodeText,
                handleEditNodeUrl,
                handlePin,
                handleVisibilityChange,

                handleDeleteNode,

                handleToggleChildNode,
                handleResetTasks,

                handlePromoteTodo,
            }}
        >
            {children}
        </NodesContext.Provider>
    )


}

export function useNodes() {
    const context = useContext(NodesContext);

    if (!context) {
        throw new Error("useNodes must be used inside NodesProvider");
    }

    return context;
}
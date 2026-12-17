import {
    doc,
    collection,
    writeBatch,

    addDoc,
    getDoc,
    getDocs,
    updateDoc,
    deleteDoc,

    query,
    where
}
    from "firebase/firestore";

import { db } from "../firebase";

import { __devDelay } from "../../dev/networkStress.ts";

import { Node } from "../../types/Node.ts";

type CreateNodeData = {
    type?: string;
    parentId?: string | null;
    text?: string;
    isPublic?: boolean;
    order?: number;
};

function removeOrphans(nodes: Node[]): Node[] {
    const childrenByParent = new Map<string, Node[]>();
    const kept: Node[] = [];

    for (const node of nodes) {
        if (!node.parentId) {
            kept.push(node);
        } else {
            const siblings = childrenByParent.get(node.parentId) ?? [];
            siblings.push(node);
            childrenByParent.set(node.parentId, siblings);
        }
    }
    
    for (let i = 0; i < kept.length; i++) {
        kept.push(...(childrenByParent.get(kept[i].id) ?? []));
    }

    return kept;
}

async function guestToAccountMigrate(userId: string, nodes: Node[]): Promise<boolean>{
    const valid = removeOrphans(nodes);

    const writes = valid.map(({ id, ...data }) => ({
        id,
        data: { ...data, ownerId: userId, isPublic: false },
    }));

    if (!import.meta.env.DEV) {
        return false;
    } 

    for (let i = 0; i < writes.length; i += 500) {
        const batch = writeBatch(db);
        for (const { id, data } of writes.slice(i, i + 500)) {
            batch.set(doc(db, "nodes", id), data);
        }
        await batch.commit();
    }

    return true;
}

async function createNode(ownerId: string, { type = "page", parentId = null, text = "", isPublic = false, order = 0 }: CreateNodeData) {
    await __devDelay();

    const docRef = await addDoc(collection(db, "nodes"), {
        type,
        parentId,
        text,
        order,
        completed: false,
        ownerId,
        isPublic,
        pinned: false,
        archived: false,
        createdAt: Date.now(),
        updatedAt: Date.now()
    });

    return docRef.id;
}

async function getNode(nodeId: string): Promise<Node | null> {
    try {
        console.log("fetching node:", nodeId);
        const docRef = doc(db, "nodes", nodeId);
        const snapshot = await getDoc(docRef);

        if (!snapshot.exists()) {
            return null;
        }

        const childrenSnapshot = await getDocs(
            query(collection(db, "nodes"), where("parentId", "==", nodeId))
        );

        const items = childrenSnapshot.docs
            .map(doc => ({
                id: doc.id,
                ...doc.data()
            } as Node))
            .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

        return {
            id: snapshot.id,
            ...snapshot.data(),
            isPublic: snapshot.data().isPublic ?? false,
            items
        } as Node
    } catch (error) {
        console.error("Failed to fetch node: ", error);
        throw error;
    }
}
async function getNodes(userId: string): Promise<Node[]> {
    try {
        const q = query(
            collection(db, "nodes"),
            where("ownerId", "==", userId)
        );

        const snapshot = await getDocs(q);

        return snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        })) as Node[];

    } catch (error) {
        console.error("Failed to fetch nodes: ", error);
        throw error;
    }
}
async function updateNode(nodeId: string, data: object) {
    await __devDelay();

    const { id: _, ownerId: __, ...updates } = data as Node;

    const docRef = doc(db, "nodes", nodeId);

    await updateDoc(docRef, {
        ...updates,
        updatedAt: Date.now(),
    });
}
async function updateNodeOptimistic(nodeId: string, data: object) {
    const docRef = doc(db, "nodes", nodeId);

    const { id: _, ownerId: __, ...updates } = data as Node;

    await updateDoc(docRef, {
        ...updates,
        updatedAt: Date.now(),
    });
}
async function resetTasks(nodeIds: Set<string>) {
    await __devDelay();
    
    await Promise.all(
        [...nodeIds].map(nodeId =>
            updateNodeOptimistic(nodeId, {
                completed: false,
            })
        )
    );
    console.log("Reset tasks: " + nodeIds.size);
}
async function reorder(reordered: Node[]){
    await Promise.all(
        reordered.map((node, index) =>
            updateNodeOptimistic(node.id, {
                order: index,
                updatedAt: Date.now()
            })
        )
    );
}

async function deleteNode(nodeId: string, ownerId: string) {
    await __devDelay();

    const childrenSnapshot = await getDocs(
        query(
            collection(db, "nodes"),
            where("parentId", "==", nodeId),
            where("ownerId", "==", ownerId)
        )
    );

    await Promise.all(
        childrenSnapshot.docs.map(child =>
            deleteNode(child.id, ownerId)
        )
    );

    await deleteDoc(doc(db, "nodes", nodeId));
}


const firestoreService = {
    nodes: {
        guestToAccountMigrate,
        createNode,

        getNode,
        getNodes,

        updateNode, updateNodeOptimistic,
        resetTasks,
        reorder,

        deleteNode,
    }
}

export default firestoreService;
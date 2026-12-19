import { Node } from "../../types/Node";

export default function removeOrphans(nodes: Node[]): Node[] {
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
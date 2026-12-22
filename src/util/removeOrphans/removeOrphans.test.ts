import { describe, test, expect } from "vitest";
import { Node } from "../../types/Node";
import removeOrphans from "./removeOrphans";

describe("removeOrphans", () => {
    test("valid batch of nodes keeps all nodes intact", () => {
        const tree: Node[] = [
            {
                id: "root",
                type: "page",
                text: "Root page",
                parentId: null,
                ownerId: "user-1",
                isPublic: false,
                pinned: false,
                archived: false,
                completed: false,
                order: 0,
                createdAt: 1787842072379,
                updatedAt: 1787842072379,
            },
            {
                id: "child",
                type: "page",
                text: "Child page",
                parentId: "root",
                ownerId: "user-1",
                isPublic: false,
                pinned: false,
                archived: false,
                completed: false,
                order: 0,
                createdAt: 1787842072379,
                updatedAt: 1787842072379,
            },
            {
                id: "grandchild",
                type: "todo",
                text: "Grandchild todo",
                parentId: "child",
                ownerId: "user-1",
                isPublic: false,
                pinned: false,
                archived: false,
                completed: false,
                order: 0,
                createdAt: 1787842072379,
                updatedAt: 1787842072379,
            },
        ];
        
        expect(removeOrphans(tree).map((n) => n.id).sort()).toEqual(["child", "grandchild", "root"]);
    });

    test("parentless node doesn't go through", () => {
        const tree: Node[] = [
            {
                id: "root",
                type: "page",
                text: "Root page",
                parentId: null,
                ownerId: "user-1",
                isPublic: false,
                pinned: false,
                archived: false,
                completed: false,
                order: 0,
                createdAt: 1787842072379,
                updatedAt: 1787842072379,
            },
            {
                id: "child",
                type: "page",
                text: "Child page",
                parentId: "root",
                ownerId: "user-1",
                isPublic: false,
                pinned: false,
                archived: false,
                completed: false,
                order: 0,
                createdAt: 1787842072379,
                updatedAt: 1787842072379,
            },
            {
                id: "grandchild",
                type: "todo",
                text: "Grandchild todo",
                parentId: "child",
                ownerId: "user-1",
                isPublic: false,
                pinned: false,
                archived: false,
                completed: false,
                order: 0,
                createdAt: 1787842072379,
                updatedAt: 1787842072379,
            },
            {
                id: "orphan",
                type: "todo",
                text: "Grandchild todo",
                parentId: "invalid",
                ownerId: "user-1",
                isPublic: false,
                pinned: false,
                archived: false,
                completed: false,
                order: 0,
                createdAt: 1787842072379,
                updatedAt: 1787842072379,
            },
        ];
        
        expect(removeOrphans(tree).map((n) => n.id).sort()).toEqual(["child", "grandchild", "root"]);
    });
});
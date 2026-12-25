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

    test("all parentless nodes batch doesn't go through", () => {
        const tree: Node[] = [
            {
                id: "orphan",
                type: "todo",
                text: "orphan",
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
            {
                id: "orphan2",
                type: "todo",
                text: "orphan",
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
            {
                id: "orphan3",
                type: "todo",
                text: "orphan",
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

        expect(removeOrphans(tree)).toEqual([]);
    });

    test("drops a cycle that has no root", () => {
        const tree: Node[] = [
            {
                id: "x",
                type: "todo",
                text: "orphan",
                parentId: "y",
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
                id: "y",
                type: "todo",
                text: "orphan",
                parentId: "x",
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
        ]

        expect(removeOrphans(tree).map((n) => n.id)).toEqual(["root"]);
    });

    test("empty input returns empty array", () => {
        const tree: Node[] = [];

        expect(removeOrphans(tree)).toEqual([]);
    });

    test("self-parent node get dropped", () => {
        const tree: Node[] = [
            {
                id: "root",
                type: "page",
                text: "Root page",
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
        ]

        expect(removeOrphans(tree)).toEqual([]);
    });
});
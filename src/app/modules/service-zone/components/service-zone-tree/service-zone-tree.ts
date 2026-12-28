import { Component, OnInit, computed, inject, output, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ServiceZoneService } from '../../../../services/service-zone.service';

export interface ServiceZoneTreeNode {
  id: string;
  name: string;
  code?: string | null;
  zoneType: string;
  isServiceable: boolean;
  isActive: boolean;
  children: ServiceZoneTreeNode[];
}

interface TreeRow {
  node: ServiceZoneTreeNode;
  depth: number;
  expanded: boolean;
  descendantCount: number;
}

@Component({
  selector: 'app-service-zone-tree',
  standalone: true,
  imports: [MatIconModule, MatButtonModule, MatTooltipModule],
  templateUrl: './service-zone-tree.html',
  styleUrl: './service-zone-tree.scss',
})
export class ServiceZoneTree implements OnInit {
  private zoneService = inject(ServiceZoneService);

  viewZone = output<ServiceZoneTreeNode>();
  editZone = output<ServiceZoneTreeNode>();

  roots = signal<ServiceZoneTreeNode[]>([]);
  isLoading = signal(false);
  loadError = signal(false);
  search = signal('');
  private expandedIds = signal<Set<string>>(new Set());

  private allNodes = computed(() => {
    const list: ServiceZoneTreeNode[] = [];
    const walk = (n: ServiceZoneTreeNode) => {
      list.push(n);
      n.children.forEach(walk);
    };
    this.roots().forEach(walk);
    return list;
  });

  totals = computed(() => {
    const nodes = this.allNodes();
    return {
      parents: this.roots().length,
      total: nodes.length,
      active: nodes.filter((n) => n.isActive).length,
    };
  });

  rows = computed<TreeRow[]>(() => {
    const query = this.search().trim().toLowerCase();
    const expanded = this.expandedIds();
    const matches = (n: ServiceZoneTreeNode): boolean =>
      n.name.toLowerCase().includes(query) ||
      (n.code ?? '').toLowerCase().includes(query) ||
      n.children.some(matches);
    const count = (n: ServiceZoneTreeNode): number =>
      n.children.reduce((sum, c) => sum + 1 + count(c), 0);

    const rows: TreeRow[] = [];
    const walk = (nodes: ServiceZoneTreeNode[], depth: number) => {
      for (const node of nodes) {
        if (query && !matches(node)) continue;
        // While searching, open every branch that leads to a match.
        const isOpen = !!query || expanded.has(node.id);
        rows.push({ node, depth, expanded: isOpen, descendantCount: count(node) });
        if (isOpen) walk(node.children, depth + 1);
      }
    };
    walk(this.roots(), 0);
    return rows;
  });

  allExpanded = computed(() =>
    this.allNodes()
      .filter((n) => n.children.length)
      .every((n) => this.expandedIds().has(n.id)),
  );

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.isLoading.set(true);
    this.loadError.set(false);
    this.zoneService.getTree().subscribe({
      next: (res) => {
        const sortTree = (nodes: any[]): ServiceZoneTreeNode[] =>
          [...(nodes ?? [])]
            .map((n) => ({ ...n, children: sortTree(n.children) }))
            .sort((a, b) => a.name.localeCompare(b.name));
        this.roots.set(res?.succeeded !== false ? sortTree(res?.data ?? res ?? []) : []);
        // Start with parent zones open so their child zones are visible.
        this.expandedIds.set(new Set(this.roots().map((r) => r.id)));
        this.isLoading.set(false);
      },
      error: () => {
        this.loadError.set(true);
        this.isLoading.set(false);
      },
    });
  }

  toggle(id: string): void {
    this.expandedIds.update((s) => {
      const next = new Set(s);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  toggleAll(): void {
    this.expandedIds.set(
      this.allExpanded() ? new Set() : new Set(this.allNodes().filter((n) => n.children.length).map((n) => n.id)),
    );
  }

  typeLabel(type: string): string {
    return (type ?? '').replace(/([a-z])([A-Z])/g, '$1 $2');
  }
}

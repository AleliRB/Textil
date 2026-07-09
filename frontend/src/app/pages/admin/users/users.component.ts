import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { UserService } from '../../../services/user.service';
import { User, Order } from '../../../types';

@Component({
  selector: 'app-users',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './users.component.html',
  styleUrl: './users.component.scss'
})
export class UsersComponent implements OnInit {
  isLoading = signal<boolean>(true);
  isHistoryLoading = signal<boolean>(false);
  users = signal<any[]>([]);
  customerOrders = signal<Order[]>([]);

  // Search & Filter
  searchQuery = signal<string>('');
  selectedRole = signal<string>('');
  selectedStatus = signal<string>('');

  // Drawer details
  isDrawerOpen = signal<boolean>(false);
  selectedUser = signal<any | null>(null);

  constructor(private userService: UserService) {}

  ngOnInit(): void {
    this.fetchData();
  }

  fetchData(): void {
    this.isLoading.set(true);
    this.userService.getUsers().subscribe({
      next: (res) => {
        this.users.set(res);
        this.isLoading.set(false);
      },
      error: () => {
        this.isLoading.set(false);
      }
    });
  }

  openDetailsDrawer(user: any): void {
    this.selectedUser.set(user);
    this.isDrawerOpen.set(true);
    this.isHistoryLoading.set(true);
    
    // Fetch this specific customer's purchase history
    this.userService.getUserOrders(user.id).subscribe({
      next: (orders) => {
        this.customerOrders.set(orders);
        this.isHistoryLoading.set(false);
      },
      error: () => {
        this.isHistoryLoading.set(false);
      }
    });
  }

  closeDrawer(): void {
    this.isDrawerOpen.set(false);
    this.selectedUser.set(null);
    this.customerOrders.set([]);
  }

  toggleBlockUser(user: any): void {
    const action = user.blocked ? this.userService.unblockUser(user.id) : this.userService.blockUser(user.id);
    action.subscribe({
      next: (updatedUser) => {
        // Update user state locally
        this.users.update(list => list.map(u => u.id === user.id ? { ...u, blocked: updatedUser.blocked } : u));
        if (this.selectedUser() && this.selectedUser()!.id === user.id) {
          this.selectedUser.set({ ...this.selectedUser()!, blocked: updatedUser.blocked });
        }
      }
    });
  }

  deleteUserAccount(id: number): void {
    if (confirm('¿Estás completamente seguro de que deseas eliminar permanentemente/soft-delete esta cuenta de cliente?')) {
      this.userService.deleteUser(id).subscribe({
        next: () => {
          this.closeDrawer();
          this.fetchData();
        }
      });
    }
  }

  getFilteredUsers(): any[] {
    return this.users().filter(u => {
      const matchesSearch = u.name.toLowerCase().includes(this.searchQuery().toLowerCase()) ||
                            u.email.toLowerCase().includes(this.searchQuery().toLowerCase());
      
      const roleStr = u.role && u.role.name ? u.role.name : '';
      const matchesRole = !this.selectedRole() || roleStr === this.selectedRole();
      
      // Filter by blocked / soft deleted status
      let matchesStatus = true;
      if (this.selectedStatus() === 'active') {
        matchesStatus = !u.blocked && !u.deletedAt;
      } else if (this.selectedStatus() === 'blocked') {
        matchesStatus = u.blocked === true;
      } else if (this.selectedStatus() === 'deleted') {
        matchesStatus = u.deletedAt !== null && u.deletedAt !== undefined;
      }

      return matchesSearch && matchesRole && matchesStatus;
    });
  }
}

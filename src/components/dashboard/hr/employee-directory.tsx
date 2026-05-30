"use client";

import { useState } from "react";
import { 
  User, 
  Mail, 
  Phone, 
  MapPin, 
  Search,
  MoreVertical,
  Plus,
  Shield,
  Building,
  Calendar,
  CreditCard
} from "lucide-react";
import { format } from "date-fns";
import { DataTable } from "@/components/shared/data-table";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription,
  DialogFooter
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import { toast } from "sonner";
import { usePermission } from "@/hooks/use-permission";
import type { ColumnDef } from "@tanstack/react-table";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface EmployeeDirectoryProps {
  initialEmployees: any[];
}

export function EmployeeDirectory({ initialEmployees }: EmployeeDirectoryProps) {
  const [employees, setEmployees] = useState(initialEmployees);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const { can } = usePermission();

  const columns: ColumnDef<any>[] = [
    {
      accessorKey: "user.name",
      header: "Employee",
      cell: ({ row }) => (
        <div className="flex items-center gap-3">
          <div className="size-10 rounded-full bg-primary/10 flex items-center justify-center font-bold text-primary">
            {row.original.user?.name?.charAt(0)}
          </div>
          <div className="flex flex-col">
            <span className="font-medium">{row.original.user?.name}</span>
            <span className="text-xs text-muted-foreground">{row.original.designation || "Employee"}</span>
          </div>
        </div>
      ),
    },
    {
      accessorKey: "department",
      header: "Department",
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          <Building className="size-3 text-muted-foreground" />
          <span className="text-sm">{row.original.department || "General"}</span>
        </div>
      ),
    },
    {
      accessorKey: "user.email",
      header: "Contact",
      cell: ({ row }) => (
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Mail className="size-3" />
            {row.original.user?.email}
          </div>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Phone className="size-3" />
            {row.original.phone || "N/A"}
          </div>
        </div>
      ),
    },
    {
      accessorKey: "joining_date",
      header: "Joined",
      cell: ({ row }) => (
        <div className="flex items-center gap-2 text-sm">
          <Calendar className="size-3 text-muted-foreground" />
          {row.original.joining_date ? format(new Date(row.original.joining_date), "MMM d, yyyy") : "N/A"}
        </div>
      ),
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => <StatusBadge status={row.original.status || 'active'} dot />,
    },
    {
      id: "actions",
      cell: ({ row }) => {
        const employee = row.original;
        
        return (
          <div className="flex justify-end">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="h-8 w-8 p-0">
                  <MoreVertical className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuLabel>Employee Actions</DropdownMenuLabel>
                <DropdownMenuItem onClick={() => {
                  // View profile logic
                }}>
                  View Profile
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => {
                  // View documents logic
                }}>
                  Documents
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                {can("hr:edit") && (
                  <DropdownMenuItem>
                    Edit Details
                  </DropdownMenuItem>
                )}
                {can("hr:view") && (
                  <DropdownMenuItem>
                    Internal Notes
                  </DropdownMenuItem>
                )}
                {can("users:update") && (
                  <DropdownMenuItem className="text-primary">
                    <Shield className="size-3 mr-2" /> Change Role
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">People Directory</h2>
          <p className="text-muted-foreground">Manage employee records, roles, and departmental data.</p>
        </div>
        {can("hr:create") && (
          <Button onClick={() => setIsAddOpen(true)}>
            <Plus className="size-4 mr-2" /> Add Employee
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl border bg-card shadow-sm flex items-center gap-4">
          <div className="size-12 rounded-full bg-blue-50 flex items-center justify-center text-blue-600">
            <User className="size-6" />
          </div>
          <div>
            <div className="text-2xl font-bold">{employees.length}</div>
            <div className="text-xs text-muted-foreground font-medium">Total Employees</div>
          </div>
        </div>
        <div className="p-4 rounded-xl border bg-card shadow-sm flex items-center gap-4">
          <div className="size-12 rounded-full bg-emerald-50 flex items-center justify-center text-emerald-600">
            <Building className="size-6" />
          </div>
          <div>
            <div className="text-2xl font-bold">6</div>
            <div className="text-xs text-muted-foreground font-medium">Departments</div>
          </div>
        </div>
        <div className="p-4 rounded-xl border bg-card shadow-sm flex items-center gap-4">
          <div className="size-12 rounded-full bg-amber-50 flex items-center justify-center text-amber-600">
            <Calendar className="size-6" />
          </div>
          <div>
            <div className="text-2xl font-bold">4</div>
            <div className="text-xs text-muted-foreground font-medium">Joined This Month</div>
          </div>
        </div>
        <div className="p-4 rounded-xl border bg-card shadow-sm flex items-center gap-4">
          <div className="size-12 rounded-full bg-purple-50 flex items-center justify-center text-purple-600">
            <Shield className="size-6" />
          </div>
          <div>
            <div className="text-2xl font-bold">12</div>
            <div className="text-xs text-muted-foreground font-medium">Managers</div>
          </div>
        </div>
      </div>

      <DataTable 
        columns={columns} 
        data={employees} 
        searchKey="user.name" 
        searchPlaceholder="Search employees..."
      />

      {/* Add Employee Dialog */}
      <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>Add New Employee</DialogTitle>
            <DialogDescription>
              Create a new employee profile. They must already have a user account.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-6 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="userId">Select User</Label>
                <Select>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose user..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1">John Doe (john@example.com)</SelectItem>
                    <SelectItem value="2">Jane Smith (jane@example.com)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="employeeId">Employee ID</Label>
                <Input id="employeeId" placeholder="EMP-001" />
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="dept">Department</Label>
                <Select>
                  <SelectTrigger>
                    <SelectValue placeholder="Select department" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ops">Operations</SelectItem>
                    <SelectItem value="it">IT Support</SelectItem>
                    <SelectItem value="sales">Sales & Marketing</SelectItem>
                    <SelectItem value="fin">Finance</SelectItem>
                    <SelectItem value="hr">HR</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="designation">Designation</Label>
                <Input id="designation" placeholder="e.g. Senior Manager" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="joining">Joining Date</Label>
                <Input id="joining" type="date" />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="phone">Phone Number</Label>
                <Input id="phone" placeholder="+91 9876543210" />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAddOpen(false)}>Cancel</Button>
            <Button disabled={isSubmitting}>
              {isSubmitting ? "Creating..." : "Create Profile"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

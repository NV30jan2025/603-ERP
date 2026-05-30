"use client";

import { useState, useEffect, type ReactElement } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Plus, UserPlus, Loader2, Briefcase } from "lucide-react";
import { toast } from "sonner";
import { createEmployee, updateEmployee } from "@/app/actions/employees";
import { getUsers } from "@/app/actions/users";
import { getLocations } from "@/app/actions/locations";
import { type DbUser, type DbLocation, type DbEmployee } from "@/types";

const employeeSchema = z.z.object({
  user_id: z.string().min(1, "Please select a user"),
  department: z.string().min(1, "Department is required"),
  designation: z.string().min(1, "Designation is required"),
  location_id: z.string().min(1, "Please select a location"),
  join_date: z.string().optional(),
});

type EmployeeFormValues = z.infer<typeof employeeSchema>;

interface EmployeeDialogProps {
  employee?: any;
  onSuccess?: () => void;
  trigger?: ReactElement | null;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function EmployeeDialog({ employee, onSuccess, trigger, open: controlledOpen, onOpenChange }: EmployeeDialogProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [users, setUsers] = useState<DbUser[]>([]);
  const [locations, setLocations] = useState<DbLocation[]>([]);
  const open = controlledOpen ?? internalOpen;
  const setOpen = (nextOpen: boolean) => {
    if (controlledOpen === undefined) {
      setInternalOpen(nextOpen);
    }
    onOpenChange?.(nextOpen);
  };

  const form = useForm<EmployeeFormValues>({
    resolver: zodResolver(employeeSchema),
    defaultValues: {
      user_id: employee?.user_id || "",
      department: employee?.department || "",
      designation: employee?.designation || "",
      location_id: employee?.location_id || "",
      join_date: employee?.join_date ? new Date(employee.join_date).toISOString().split("T")[0] : "",
    },
  });

  // Reset form when employee changes or dialog opens
  useEffect(() => {
    if (open && employee) {
      form.reset({
        user_id: employee.user_id || "",
        department: employee.department || "",
        designation: employee.designation || "",
        location_id: employee.location_id || "",
        join_date: employee.join_date ? new Date(employee.join_date).toISOString().split("T")[0] : "",
      });
    } else if (open && !employee) {
      form.reset({
        user_id: "",
        department: "",
        designation: "",
        location_id: "",
        join_date: "",
      });
    }
  }, [open, employee, form]);

  useEffect(() => {
    if (open) {
      const fetchData = async () => {
        try {
          const [usersData, locationsData] = await Promise.all([
            getUsers(),
            getLocations(),
          ]);
          // Filter roles that are considered employees
          const employeeRoles = ["employee", "manager", "hr", "community_manager", "director"];
          setUsers(usersData.filter(u => employeeRoles.includes(u.role)));
          setLocations(locationsData);
        } catch (error) {
          console.error("Error fetching data:", error);
        }
      };
      fetchData();
    }
  }, [open]);

  const onSubmit = async (values: EmployeeFormValues) => {
    setIsLoading(true);
    try {
      if (employee) {
        await updateEmployee(employee.id, values);
        toast.success("Employee updated successfully");
      } else {
        await createEmployee(values);
        toast.success("Employee record created successfully");
      }
      setOpen(false);
      form.reset();
      onSuccess?.();
    } catch (error: any) {
      toast.error(error.message || "Something went wrong");
    } finally {
      setIsLoading(false);
    }
  };

  const resolvedTrigger = trigger !== undefined
    ? trigger
    : (
      <Button className="cursor-pointer">
        <Plus className="mr-2 h-4 w-4" />
        {employee ? "Edit Employee" : "Add Employee Record"}
      </Button>
    );

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {resolvedTrigger && (
        <DialogTrigger asChild>
          {resolvedTrigger}
        </DialogTrigger>
      )}
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>{employee ? "Edit Employee Details" : "Add New Employee Record"}</DialogTitle>
          <DialogDescription>
            {employee
              ? "Update professional details for this team member."
              : "Link an existing user to a department, designation, and location."}
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
            <FormField
              control={form.control}
              name="user_id"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Team Member</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value} disabled={!!employee}>
                    <FormControl>
                      <SelectTrigger className="cursor-pointer">
                        <SelectValue placeholder="Select user" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {users.map((user) => (
                        <SelectItem key={user.id} value={user.id}>
                          {user.full_name} ({user.role.replace("_", " ")})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="department"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Department</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger className="cursor-pointer">
                          <SelectValue placeholder="Select department" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="Operations">Operations</SelectItem>
                        <SelectItem value="Sales">Sales</SelectItem>
                        <SelectItem value="Marketing">Marketing</SelectItem>
                        <SelectItem value="HR">HR</SelectItem>
                        <SelectItem value="Finance">Finance</SelectItem>
                        <SelectItem value="IT">IT</SelectItem>
                        <SelectItem value="Community">Community</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="designation"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Designation</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g., Community Manager" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="location_id"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Primary Location</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger className="cursor-pointer">
                          <SelectValue placeholder="Select location" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {locations.map((loc) => (
                          <SelectItem key={loc.id} value={loc.id}>
                            {loc.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="join_date"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Join Date</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <DialogFooter className="pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setOpen(false)}
                className="cursor-pointer"
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isLoading} className="cursor-pointer">
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  employee ? "Update Employee" : "Create Record"
                )}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

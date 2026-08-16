
"use client";

import {
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
} from "@/components/ui/table";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { MoreHorizontal, Loader2, CheckCircle, Pencil, ShieldCheck } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { UserRole } from "@/lib/types";
import Link from "next/link";

interface Column {
  accessorKey: string;
  header: string;
}

interface Data {
  id: string;
  status?: string;
  role?: UserRole;
  specialty?: string; // Doctor specific
  [key: string]: any;
}

interface ManagementTableProps {
  title?: string;
  columns: Column[];
  data: Data[];
  isLoading: boolean;
  onEdit?: (id: string) => void;
  onDelete?: (id: string) => void;
  onChangeStatus?: (id: string) => void; // More generic status change
}

export function ManagementTable({ title, columns, data, isLoading, onEdit, onDelete, onChangeStatus }: ManagementTableProps) {
  const getDetailsLink = (row: Data) => {
    if (row.role && ['patient', 'admin', 'pharmacy'].includes(row.role)) {
      return `/admin/user/${row.id}`;
    }
    if (row.role === 'doctor' || row.specialty) {
       return `/admin/user/${row.id}`; // Doctors are also users
    }
    return '#';
  };
  
  const isDoctor = (row: Data) => !!row.specialty;

  return (
    <Card>
      {title && (
        <CardHeader>
          <CardTitle className="font-headline">{title}</CardTitle>
        </CardHeader>
      )}
      <CardContent>
        {isLoading ? (
          <div className="flex justify-center items-center py-10">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                {columns.map((col) => (
                  <TableHead key={col.accessorKey}>{col.header}</TableHead>
                ))}
                <TableHead>
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.map((row) => (
                <TableRow key={row.id}>
                  {columns.map((col) => (
                    <TableCell key={col.accessorKey}>{row[col.accessorKey]}</TableCell>
                  ))}
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button aria-haspopup="true" size="icon" variant="ghost">
                          <MoreHorizontal className="h-4 w-4" />
                          <span className="sr-only">Toggle menu</span>
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuLabel>Actions</DropdownMenuLabel>
                        {(row.role) && (
                           <DropdownMenuItem asChild>
                             <Link href={getDetailsLink(row)}>
                               <Pencil className="mr-2 h-4 w-4" />
                               View User Details
                             </Link>
                           </DropdownMenuItem>
                        )}
                        {onEdit && <DropdownMenuItem onClick={() => onEdit(row.id)}>Edit Info</DropdownMenuItem>}
                        {isDoctor(row) && onChangeStatus && (
                          <DropdownMenuItem onClick={() => onChangeStatus(row.id)}>
                            <ShieldCheck className="mr-2 h-4 w-4" />
                            Change Status
                          </DropdownMenuItem>
                        )}
                        {onDelete && <DropdownMenuItem className="text-destructive" onClick={() => onDelete(row.id)}>Delete</DropdownMenuItem>}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}

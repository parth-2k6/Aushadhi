
"use client";

import { useState, useEffect } from "react";
import { useApp } from "@/hooks/use-app";
import { db } from "@/lib/firebase";
import { collection, query, where, onSnapshot, doc, updateDoc, getDoc } from "firebase/firestore";
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Loader2, PackageCheck, PackageX, ShoppingCart, MoreHorizontal, CheckCircle, Truck, Info, Download, Eye } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import Image from "next/image";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import jsPDF from "jspdf";

export type OrderStatus = 'pending' | 'accepted' | 'declined' | 'awaiting_payment' | 'processing' | 'out_for_delivery' | 'completed';
export type PaymentMethod = 'online' | 'cash';

interface Order {
    id: string;
    patientName: string;
    medicineName: string;
    quantity: number;
    totalPrice: number;
    status: OrderStatus;
    paymentMethod: PaymentMethod;
    paymentScreenshotUrl?: string;
}

export function OrderRequests() {
    const { user } = useApp();
    const [orders, setOrders] = useState<Order[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [viewingScreenshot, setViewingScreenshot] = useState<string | null>(null);
    const { toast } = useToast();
    const [isClient, setIsClient] = useState(false);

    useEffect(() => {
        setIsClient(true);
    }, []);

    useEffect(() => {
        if (!user) return;

        const q = query(collection(db, "orders"), where("pharmacyId", "==", user.id));
        const unsubscribe = onSnapshot(q, (querySnapshot) => {
            const ordersData: Order[] = [];
            querySnapshot.forEach((doc) => {
                ordersData.push({ id: doc.id, ...doc.data() } as Order);
            });
            // Sort by pending first, then by creation date
            setOrders(ordersData.sort((a, b) => {
                if (a.status === 'pending' && b.status !== 'pending') return -1;
                if (a.status !== 'pending' && b.status === 'pending') return 1;
                return 0; // In a real app, sort by timestamp
            }));
            setIsLoading(false);
        });

        return () => unsubscribe();
    }, [user]);

    const handleUpdateOrderStatus = async (order: Order, status: OrderStatus) => {
        const orderRef = doc(db, "orders", order.id);
        try {
            await updateDoc(orderRef, { status });
            toast({
                title: "Order Updated",
                description: `The order has been marked as ${status.replace('_', ' ')}.`,
            });

            if (status === 'accepted') {
                 if (user?.id) {
                    if (order.paymentMethod === 'cash') {
                         await updateDoc(orderRef, { status: 'processing' });
                         toast({ title: "Order is Cash on Delivery", description: "Order moved to processing."});
                         return;
                    }

                    const pharmacyRef = doc(db, "pharmacies", user.id);
                    const pharmacySnap = await getDoc(pharmacyRef);
                    if (pharmacySnap.exists()) {
                        const data = pharmacySnap.data();
                        const paymentDetails = data.paymentDetails || "";
                        const qrCodeUrl = data.qrCodeUrl || "";

                        let message = "Please pay for your order.";
                        if (paymentDetails || qrCodeUrl) {
                            message = `Please use the following details for payment:\n\n${paymentDetails}\n${qrCodeUrl ? 'See QR code in order details.' : ''}`;
                        } else {
                            message = 'Please contact the pharmacy for payment instructions.';
                        }
                        
                        // This alert simulates a notification to the patient.
                        alert(`Order accepted! Payment request sent to patient:\n\n${message}`);
                        await updateDoc(orderRef, { status: 'awaiting_payment' });
                    }
                }
            }

        } catch (error) {
            toast({
                title: "Error",
                description: "Failed to update order status.",
                variant: "destructive",
            });
        }
    };

    const handleDownloadBill = (order: Order) => {
        if (!user) return;
        const pdf = new jsPDF();

        pdf.setFontSize(20);
        pdf.text("E-Bill / Invoice", 10, 20);
        
        pdf.setFontSize(12);
        pdf.text(`Order ID: #${order.id}`, 10, 30);
        if(isClient) {
            pdf.text(`Date: ${new Date().toLocaleDateString()}`, 10, 35);
        }
        
        pdf.line(10, 40, 200, 40);

        pdf.text(`Pharmacy: ${user.name}`, 10, 50);
        pdf.text(`Patient: ${order.patientName}`, 10, 55);

        pdf.line(10, 60, 200, 60);

        pdf.text("Description", 10, 70);
        pdf.text("Qty", 120, 70);
        pdf.text("Price", 150, 70);
        pdf.text("Total", 180, 70);
        pdf.line(10, 75, 200, 75);

        const medicineName = order.medicineName.charAt(0).toUpperCase() + order.medicineName.slice(1);
        pdf.text(medicineName, 10, 85);
        pdf.text(order.quantity.toString(), 120, 85);
        pdf.text(`₹${(order.totalPrice / order.quantity).toFixed(2)}`, 150, 85);
        pdf.text(`₹${order.totalPrice.toFixed(2)}`, 180, 85);

        pdf.line(10, 95, 200, 95);

        pdf.setFontSize(14);
        pdf.text("Total:", 150, 105);
        pdf.text(`₹${order.totalPrice.toFixed(2)}`, 180, 105);
        
        pdf.setFontSize(10);
        pdf.text("Status: " + order.status.replace(/_/g, ' '), 10, 115);
        if (order.paymentMethod) {
            pdf.text("Payment Method: " + order.paymentMethod.charAt(0).toUpperCase() + order.paymentMethod.slice(1), 10, 120);
        }

        
        pdf.setFontSize(12);
        pdf.text("Thank you for your purchase!", 10, 130);

        pdf.save(`bill-${order.id}.pdf`);

        toast({ title: "E-Bill Downloaded", description: `A bill for order ${order.id} has been downloaded.` });
    };
    
    const getStatusVariant = (status: OrderStatus) => {
        switch(status) {
            case 'pending': return 'outline';
            case 'awaiting_payment':
            case 'processing':
                return 'default';
            case 'completed': return 'secondary';
            case 'declined': return 'destructive';
            case 'out_for_delivery': return 'default'; // Could be a different color
            default: return 'outline';
        }
    }

    return (
        <>
        <Card>
            <CardHeader>
                <CardTitle className="font-headline flex items-center gap-2"><ShoppingCart /> Order Requests</CardTitle>
                <CardDescription>Manage incoming medicine orders from patients.</CardDescription>
            </CardHeader>
            <CardContent>
                {isLoading ? (
                    <div className="flex justify-center items-center py-10">
                        <Loader2 className="h-8 w-8 animate-spin text-primary" />
                    </div>
                ) : orders.length === 0 ? (
                    <p className="text-muted-foreground text-center py-10">No pending orders at the moment.</p>
                ) : (
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Patient</TableHead>
                                <TableHead>Medicine</TableHead>
                                <TableHead className="text-center">Payment</TableHead>
                                <TableHead className="text-center">Total</TableHead>
                                <TableHead className="text-center">Status</TableHead>
                                <TableHead className="text-right">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {orders.map((order) => (
                                <TableRow key={order.id}>
                                    <TableCell className="font-medium">{order.patientName}</TableCell>
                                    <TableCell className="capitalize">{order.medicineName}</TableCell>
                                    <TableCell className="text-center capitalize">{order.paymentMethod}</TableCell>
                                    <TableCell className="text-center">₹{order.totalPrice.toFixed(2)}</TableCell>
                                    <TableCell className="text-center">
                                        <div className="flex flex-col items-center gap-1">
                                            <Badge variant={getStatusVariant(order.status)}>
                                                {order.status.replace(/_/g, ' ')}
                                            </Badge>
                                            {order.paymentScreenshotUrl && (
                                                <Button variant="link" size="sm" className="h-auto p-0 text-xs" onClick={() => setViewingScreenshot(order.paymentScreenshotUrl)}>
                                                    View Proof
                                                </Button>
                                            )}
                                        </div>
                                    </TableCell>
                                    <TableCell className="text-right">
                                       <DropdownMenu>
                                            <DropdownMenuTrigger asChild>
                                                <Button variant="ghost" size="icon">
                                                <MoreHorizontal className="h-4 w-4" />
                                                </Button>
                                            </DropdownMenuTrigger>
                                            <DropdownMenuContent align="end">
                                                <DropdownMenuLabel>Update Status</DropdownMenuLabel>
                                                <DropdownMenuSeparator />
                                                {order.status === 'pending' &&
                                                    <DropdownMenuItem onClick={() => handleUpdateOrderStatus(order, 'accepted')}>
                                                        <PackageCheck className="mr-2 h-4 w-4" /> Accept Order
                                                    </DropdownMenuItem>
                                                }
                                                 {order.status === 'pending' &&
                                                    <DropdownMenuItem className="text-destructive" onClick={() => handleUpdateOrderStatus(order, 'declined')}>
                                                        <PackageX className="mr-2 h-4 w-4" /> Decline Order
                                                    </DropdownMenuItem>
                                                }
                                                {['awaiting_payment', 'accepted', 'processing'].includes(order.status) && (
                                                    <DropdownMenuItem onClick={() => handleUpdateOrderStatus(order, 'processing')}>
                                                        <Info className="mr-2 h-4 w-4" /> Mark as Paid/Processing
                                                    </DropdownMenuItem>
                                                )}
                                                {order.status === 'processing' &&
                                                    <DropdownMenuItem onClick={() => handleUpdateOrderStatus(order, 'out_for_delivery')}>
                                                        <Truck className="mr-2 h-4 w-4" /> Out for Delivery
                                                    </DropdownMenuItem>
                                                }
                                                {order.status === 'out_for_delivery' &&
                                                    <DropdownMenuItem onClick={() => handleUpdateOrderStatus(order, 'completed')}>
                                                        <CheckCircle className="mr-2 h-4 w-4" /> Mark as Completed
                                                    </DropdownMenuItem>
                                                }
                                                <DropdownMenuSeparator />
                                                <DropdownMenuItem disabled={order.status !== 'completed'} onClick={() => handleDownloadBill(order)}>
                                                    <Download className="mr-2 h-4 w-4" /> Download Bill
                                                </DropdownMenuItem>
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

        <Dialog open={!!viewingScreenshot} onOpenChange={(isOpen) => !isOpen && setViewingScreenshot(null)}>
            <DialogContent className="max-w-md">
                <DialogHeader>
                    <DialogTitle>Payment Screenshot</DialogTitle>
                </DialogHeader>
                {viewingScreenshot && (
                     <div className="relative w-full aspect-square mt-4">
                        <Image src={viewingScreenshot} alt="Payment Screenshot" layout="fill" objectFit="contain" />
                    </div>
                )}
            </DialogContent>
        </Dialog>
        </>
    );
}

    

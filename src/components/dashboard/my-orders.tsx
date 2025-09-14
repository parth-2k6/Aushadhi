
"use client";

import { useState, useEffect } from "react";
import { useApp } from "@/hooks/use-app";
import { db } from "@/lib/firebase";
import { collection, query, where, onSnapshot } from "firebase/firestore";
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Loader2, ShoppingBag, Upload, Download } from "lucide-react";
import type { OrderStatus } from "../pharmacy/order-requests";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { doc, updateDoc } from "firebase/firestore";
import jsPDF from "jspdf";


interface Order {
    id: string;
    pharmacyName: string;
    medicineName: string;
    quantity: number;
    totalPrice: number;
    status: OrderStatus;
    paymentScreenshotUrl?: string;
    createdAt: { seconds: number, nanoseconds: number };
}

export function MyOrders() {
    const { user } = useApp();
    const [orders, setOrders] = useState<Order[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isUploadDialogOpen, setIsUploadDialogOpen] = useState(false);
    const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
    const [isUploading, setIsUploading] = useState(false);
    const { toast } = useToast();
    const [isClient, setIsClient] = useState(false);

    useEffect(() => {
        setIsClient(true);
    }, []);

    useEffect(() => {
        if (!user) return;

        const q = query(collection(db, "orders"), where("patientId", "==", user.id));
        const unsubscribe = onSnapshot(q, (querySnapshot) => {
            const ordersData: Order[] = [];
            querySnapshot.forEach((doc) => {
                ordersData.push({ id: doc.id, ...doc.data() } as Order);
            });
            // Sort by most recent
            setOrders(ordersData.sort((a, b) => b.createdAt.seconds - a.createdAt.seconds));
            setIsLoading(false);
        });

        return () => unsubscribe();
    }, [user]);

    const getStatusVariant = (status: OrderStatus) => {
        switch(status) {
            case 'pending': return 'outline';
            case 'awaiting_payment': return 'default';
            case 'processing': return 'default';
            case 'completed': return 'secondary';
            case 'declined': return 'destructive';
            case 'out_for_delivery': return 'default';
            default: return 'outline';
        }
    }
    
    const handleUploadClick = (order: Order) => {
        setSelectedOrder(order);
        setIsUploadDialogOpen(true);
    };

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (!e.target.files || !selectedOrder) return;
        
        setIsUploading(true);
        // This is a simulation. In a real app, you would upload to a service like Firebase Storage
        // and get a URL back. For now, we'll use a placeholder URL and update the order status.
        try {
            const orderRef = doc(db, "orders", selectedOrder.id);
            await updateDoc(orderRef, {
                paymentScreenshotUrl: "https://picsum.photos/seed/payment-proof/400/600",
                status: 'processing' // Move to processing after payment upload
            });
            toast({ title: "Upload Successful", description: "Your payment screenshot has been uploaded. The pharmacy will now process your order." });
            setIsUploadDialogOpen(false);
        } catch (error) {
            toast({ title: "Upload Failed", description: "There was an error uploading your file.", variant: "destructive"});
        } finally {
            setIsUploading(false);
        }
    };
    
    const handleDownloadBill = (order: Order) => {
        if (!user) return;
        const doc = new jsPDF();

        doc.setFontSize(20);
        doc.text("E-Bill / Invoice", 10, 20);
        
        doc.setFontSize(12);
        doc.text(`Order ID: #${order.id}`, 10, 30);
        if (isClient) {
            doc.text(`Date: ${new Date().toLocaleDateString()}`, 10, 35);
        }
        
        doc.line(10, 40, 200, 40);

        doc.text(`Pharmacy: ${order.pharmacyName}`, 10, 50);
        doc.text(`Patient: ${user.name}`, 10, 55);

        doc.line(10, 60, 200, 60);

        doc.text("Description", 10, 70);
        doc.text("Qty", 120, 70);
        doc.text("Price", 150, 70);
        doc.text("Total", 180, 70);
        doc.line(10, 75, 200, 75);

        const medicineName = order.medicineName.charAt(0).toUpperCase() + order.medicineName.slice(1);
        doc.text(medicineName, 10, 85);
        doc.text(order.quantity.toString(), 120, 85);
        doc.text(`₹${(order.totalPrice / order.quantity).toFixed(2)}`, 150, 85);
        doc.text(`₹${order.totalPrice.toFixed(2)}`, 180, 85);

        doc.line(10, 95, 200, 95);

        doc.setFontSize(14);
        doc.text("Total:", 150, 105);
        doc.text(`₹${order.totalPrice.toFixed(2)}`, 180, 105);
        
        doc.setFontSize(10);
        doc.text("Status: " + order.status.replace(/_/g, ' '), 10, 115);
        
        doc.setFontSize(12);
        doc.text("Thank you for your purchase!", 10, 130);

        doc.save(`bill-${order.id}.pdf`);
        
        toast({ title: "E-Bill Downloaded", description: `Your bill for order #${order.id} has been downloaded.` });
    };

    return (
        <>
        <Card>
            <CardHeader>
                <CardTitle className="font-headline flex items-center gap-2"><ShoppingBag /> My Orders</CardTitle>
                <CardDescription>Track the status of your recent medicine orders.</CardDescription>
            </CardHeader>
            <CardContent>
                {isLoading ? (
                    <div className="flex justify-center items-center py-10">
                        <Loader2 className="h-8 w-8 animate-spin text-primary" />
                    </div>
                ) : orders.length === 0 ? (
                    <p className="text-muted-foreground text-center py-10">You haven't placed any orders yet.</p>
                ) : (
                    <div className="max-h-[400px] overflow-y-auto">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Pharmacy</TableHead>
                                <TableHead>Medicine</TableHead>
                                <TableHead className="text-center">Status</TableHead>
                                <TableHead className="text-right">Total</TableHead>
                                <TableHead className="text-right">Action</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {orders.map((order) => (
                                <TableRow key={order.id}>
                                    <TableCell className="font-medium">{order.pharmacyName}</TableCell>
                                    <TableCell className="capitalize">{order.medicineName}</TableCell>
                                    <TableCell className="text-center">
                                        <Badge variant={getStatusVariant(order.status)}>
                                            {order.status.replace(/_/g, ' ')}
                                        </Badge>
                                    </TableCell>
                                    <TableCell className="text-right">₹{order.totalPrice.toFixed(2)}</TableCell>
                                    <TableCell className="text-right">
                                        {order.status === 'awaiting_payment' && !order.paymentScreenshotUrl && (
                                            <Button size="sm" onClick={() => handleUploadClick(order)}>
                                                <Upload className="mr-2 h-4 w-4" />
                                                Upload Payment
                                            </Button>
                                        )}
                                        {order.status === 'completed' && (
                                            <Button size="sm" variant="outline" onClick={() => handleDownloadBill(order)}>
                                                <Download className="mr-2 h-4 w-4" />
                                                Download Bill
                                            </Button>
                                        )}
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                    </div>
                )}
            </CardContent>
        </Card>
        
        {selectedOrder && (
            <Dialog open={isUploadDialogOpen} onOpenChange={setIsUploadDialogOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Upload Payment Screenshot</DialogTitle>
                        <DialogDescription>
                            Please upload a screenshot of your payment for the order of {selectedOrder.medicineName}.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="py-4">
                        <Label htmlFor="payment-screenshot">Payment Screenshot</Label>
                        <Input id="payment-screenshot" type="file" accept="image/*" onChange={handleFileUpload} disabled={isUploading} />
                         <p className="text-xs text-muted-foreground mt-2">The file upload is simulated.</p>
                    </div>
                    <DialogFooter>
                        <DialogClose asChild>
                            <Button variant="outline" disabled={isUploading}>Cancel</Button>
                        </DialogClose>
                        {isUploading && <Loader2 className="h-4 w-4 animate-spin" />}
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        )}
        </>
    );
}

    

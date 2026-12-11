import { useState, useMemo, useCallback, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useForm, type SubmitHandler, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { toast } from "sonner";
import {
  Plus,
  Pencil,
  Trash2,
  X,
  ChevronRight,
  Check,
  AlertTriangle,
  Diamond,
  Gem,
  ArrowLeft,
  FileText,
} from "lucide-react";
import { useKeyboardNavigation } from "@/hooks/useKeyboardNavigation";
import { useFormPersistence } from "@/hooks/useFormPersistence";
import {
  getMicroDiamonds,
  saveMicroDiamonds,
  addMicroDiamond,
  updateMicroDiamond,
  deleteMicroDiamond,
  getADDiamonds,
  saveADDiamonds,
  addADDiamond,
  updateADDiamond,
  deleteADDiamond,
  getADShapes,
  saveADShapes,
  getOrders,
  addADShape,
  deleteADShape,
} from "@/lib/db";
import { PageToolbar } from "@/components/layouts/AppLayout";
import { SearchInput } from "@/components/common/SearchInput";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import type { MicroDiamond, ADDiamond, StoneCategory } from "@/types/erp";

const microSchema = z.object({
  size: z.string().min(1, "Size required"),
  quantity: z.preprocess(
    (v) => (v === "" ? 0 : Number(v)),
    z.number().min(0, "Quantity must be positive"),
  ),
  weight: z.preprocess(
    (v) => (v === "" ? 0 : Number(v)),
    z.number().min(0, "Weight must be positive"),
  ),
  pricePer1000: z.preprocess(
    (v) => (v === "" ? 0 : Number(v)),
    z.number().min(0, "Price must be positive"),
  ),
  isActive: z.boolean().default(true),
});

const adSchema = z.object({
  shapeId: z.string().min(1, "Shape required"),
  size: z.string().min(1, "Size required"),
  color: z.string().optional(),
  quantity: z.preprocess(
    (v) => (v === "" ? 0 : Number(v)),
    z.number().min(0, "Quantity must be positive"),
  ),
  weight: z.preprocess(
    (v) => (v === "" ? 0 : Number(v)),
    z.number().min(0, "Weight must be positive"),
  ),
  pricePerPiece: z.preprocess(
    (v) => (v === "" ? 0 : Number(v)),
    z.number().min(0, "Price must be positive"),
  ),
  isActive: z.boolean().default(true),
});

type MicroForm = z.infer<typeof microSchema>;
type ADForm = z.infer<typeof adSchema>;
type MicroFormValues = z.infer<typeof microSchema>;
type ADFormValues = z.infer<typeof adSchema>;

const SHAPES = [
  "Round",
  "Oval",
  "Marquise",
  "Pear",
  "Cushion",
  "Princess",
  "Emerald",
  "Heart",
  "Other",
];
const GRADES = ["VS", "SI", "VVS", "F", "IF", "Other"];

type ViewMode =
  | "landing"
  | "micro-list"
  | "micro-detail"
  | "micro-add"
  | "micro-edit"
  | "ad-shapes"
  | "ad-colors"
  | "ad-sizes"
  | "ad-detail"
  | "ad-add"
  | "ad-edit";

function FieldRow({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="grid grid-cols-[150px_1fr] items-start gap-3 py-2 border-b border-border/50 last:border-0">
      <span className="text-xs font-medium text-muted-foreground pt-2 text-right">
        {label}
      </span>
      <div>{children}</div>
    </div>
  );
}

function CategorySelector({
  type,
  value,
  onChange,
}: {
  type: "micro" | "ad";
  value: string;
  onChange: (v: string) => void;
}) {
  const [cats, setCats] = useState<StoneCategory[]>(() =>
    getStoneCategories().filter((c) => c.type === type),
  );
  const [newCat, setNewCat] = useState("");
  const handleAdd = () => {
    if (!newCat.trim()) return;
    const c = addStoneCategory(newCat.trim(), type);
    setCats((p) => [...p, c]);
    onChange(c.id);
    setNewCat("");
  };
  return (
    <div className="flex flex-col gap-1">
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger className="h-8 text-sm" data-kbd-field>
          <SelectValue placeholder="Select category" />
        </SelectTrigger>
        <SelectContent>
          {cats.map((c) => (
            <SelectItem key={c.id} value={c.id}>
              {c.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <div className="flex gap-1">
        <Input
          value={newCat}
          onChange={(e) => setNewCat(e.target.value)}
          placeholder="New category…"
          className="h-7 text-xs"
          onKeyDown={(e) =>
            e.key === "Enter" && (e.preventDefault(), handleAdd())
          }
        />
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="h-7 text-xs px-2"
          onClick={handleAdd}
        >
          Add
        </Button>
      </div>
    </div>
  );
}

function MicroDiamondFormPage({
  stone,
  onSave,
  onCancel,
}: {
  stone?: any;
  onSave: () => void;
  onCancel: () => void;
}) {
  const [restockAmount, setRestockAmount] = useState(0);

  const form = useForm<MicroFormValues>({
    resolver: zodResolver(microSchema) as Resolver<MicroFormValues>,
    defaultValues: stone
      ? {
          size: stone.size,
          quantity: stone.quantity || 0,
          weight: stone.weight || 0,
          pricePer1000: stone.price_per_1000 || 0,
          isActive: stone.isActive !== false,
        }
      : { isActive: true, quantity: 0, weight: 0, pricePer1000: 0 },
  });

  // Form persistence - only for new stones (not when editing)
  const { clearPersistence, markAsDirty } = useFormPersistence('new_micro_diamond', {
    onSave: () => form.getValues(),
    onLoad: (data) => {
      if (!stone) {
        form.reset(data);
      }
    },
    enabled: !stone, // Only enable for new stones
  });

  // Watch form changes to mark as dirty (only for new stones)
  useEffect(() => {
    if (!stone) {
      const subscription = form.watch(() => markAsDirty());
      return () => subscription.unsubscribe();
    }
  }, [form, markAsDirty, stone]);

  // Reset form when stone prop changes (to load fresh data after edit)
  useEffect(() => {
    if (stone) {
      form.reset({
        size: stone.size,
        quantity: stone.quantity || 0,
        weight: stone.weight || 0,
        pricePer1000: stone.price_per_1000 || 0,
        isActive: stone.isActive !== false,
      });
    } else {
      form.reset({
        isActive: true,
        quantity: 0,
        weight: 0,
        pricePer1000: 0,
      });
    }
  }, [stone, form]);

  // Keyboard navigation for the form
  const { containerRef: formRef } = useKeyboardNavigation({
    onSubmit: () => form.handleSubmit(onSubmit)(),
    onCancel: onCancel,
    enableEnterNavigation: true,
    enableArrowKeys: true,
  });

  const onSubmit: SubmitHandler<MicroFormValues> = async (v) => {
    try {
      // Ensure all numeric values are properly converted
      const quantity = Number(v.quantity) || 0;
      const weight = Number(v.weight) || 0;
      const pricePer1000 = Number(v.pricePer1000) || 0;
      const restock = Number(restockAmount) || 0;

      if (stone) {
        // If restocking, add to both quantity and totalQuantity
        const finalQuantity = restock > 0 ? quantity + restock : quantity;
        updateMicroDiamond(stone.id, {
          size: v.size,
          quantity: finalQuantity,
          totalQuantity: restock > 0 ? (stone.totalQuantity || quantity) + restock : undefined,
          weight,
          price_per_1000: pricePer1000,
          isActive: v.isActive,
        });
        toast.success(restock > 0 ? `Micro diamond restocked (+${restock})` : "Micro diamond updated");
      } else {
        addMicroDiamond({
          size: v.size,
          quantity,
          weight,
          price_per_1000: pricePer1000,
          isActive: v.isActive,
        });
        toast.success("Micro diamond added");
        clearPersistence(); // Clear after successful save (only for new stones)
      }
      onSave();
    } catch (e) {
      toast.error("Failed to save");
      console.error(e);
    }
  };

  return (
    <div className="page-panel">
      <div className="page-panel-header">
        <button
          onClick={() => {
            if (!stone) clearPersistence();
            onCancel();
          }}
          className="flex items-center gap-1 text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft size={13} />
        </button>
        <Separator orientation="vertical" className="h-4" />
        <span
          className="text-[11px] text-muted-foreground cursor-pointer hover:text-foreground"
          onClick={() => {
            if (!stone) clearPersistence();
            onCancel();
          }}
        >
          Stones
        </span>
        <ChevronRight size={10} className="text-muted-foreground/40" />
        <span className="text-[11px] text-muted-foreground">Micro Diamond</span>
        <ChevronRight size={10} className="text-muted-foreground/40" />
        <span className="text-[11px] font-medium">
          {stone ? `Edit: ${stone.size}` : "New Micro Diamond"}
        </span>
        <div className="flex-1" />
        <Button
          size="sm"
          variant="outline"
          className="h-7 text-xs"
          onClick={() => {
            if (!stone) clearPersistence();
            onCancel();
          }}
        >
          <X size={12} className="mr-1" />
          Cancel
        </Button>
        <Button
          size="sm"
          className="h-7 text-xs"
          onClick={form.handleSubmit(onSubmit)}
        >
          <Check size={12} className="mr-1" />
          {stone ? "Save" : "Add Stone"}
        </Button>
      </div>
      <div className="page-panel-body">
        <Form {...form}>
          <form ref={formRef} onSubmit={(e) => e.preventDefault()} className="max-w-xl mx-auto">
            <div className="card-l1">
              <div className="px-4 py-2.5 border-b border-border bg-muted/30">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  Micro Diamond Details
                </span>
              </div>
              <div className="px-4 py-1">
                <FieldRow label="Size *">
                  <FormField
                    control={form.control}
                    name="size"
                    render={({ field }) => (
                      <FormItem>
                        <FormControl>
                          <Input
                            {...field}
                            className="h-8 text-sm"
                            placeholder="e.g. 1.30 mm"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </FieldRow>
                <FieldRow label="Quantity *">
                  <FormField
                    control={form.control}
                    name="quantity"
                    render={({ field }) => (
                      <FormItem>
                        <FormControl>
                          <Input
                            {...field}
                            type="number"
                            step="1"
                            className="h-8 text-sm"
                            placeholder="Number of stones"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </FieldRow>
                {stone && (
                  <FieldRow label="Restock (Add Stock)">
                    <div className="flex items-center gap-2">
                      <Input
                        type="number"
                        step="1"
                        min="0"
                        value={restockAmount || ""}
                        onChange={(e) => setRestockAmount(Number(e.target.value))}
                        className="h-8 text-sm w-32"
                        placeholder="0"
                      />
                      <span className="text-xs text-muted-foreground">
                        {restockAmount > 0 && (
                          <span className="text-accent font-medium">
                            New total: {(stone.quantity || 0) + Number(restockAmount)} / {(stone.totalQuantity || stone.quantity || 0) + Number(restockAmount)}
                          </span>
                        )}
                      </span>
                    </div>
                  </FieldRow>
                )}
                <FieldRow label="Weight (grams) *">
                  <FormField
                    control={form.control}
                    name="weight"
                    render={({ field }) => (
                      <FormItem>
                        <FormControl>
                          <Input
                            {...field}
                            type="number"
                            step="0.001"
                            className="h-8 text-sm"
                            placeholder="Total weight in grams"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </FieldRow>
                <FieldRow label="Price per 1000">
                  <FormField
                    control={form.control}
                    name="pricePer1000"
                    render={({ field }) => (
                      <FormItem>
                        <FormControl>
                          <Input
                            {...field}
                            type="number"
                            step="0.01"
                            className="h-8 text-sm"
                            placeholder="Price per 1000 stones"
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                </FieldRow>
                <FieldRow label="Active">
                  <FormField
                    control={form.control}
                    name="isActive"
                    render={({ field }) => (
                      <FormItem>
                        <div className="flex items-center gap-2 py-1">
                          <FormControl>
                            <Switch
                              checked={field.value}
                              onCheckedChange={field.onChange}
                            />
                          </FormControl>
                          <Label className="text-xs">
                            {field.value ? "Active" : "Inactive"}
                          </Label>
                        </div>
                      </FormItem>
                    )}
                  />
                </FieldRow>
              </div>
            </div>
          </form>
        </Form>
      </div>
    </div>
  );
}

function MicroDetailPage({
  stone,
  onEdit,
  onBack,
  onDelete,
}: {
  stone: any;
  onEdit: () => void;
  onBack: () => void;
  onDelete: () => void;
}) {
  const navigate = useNavigate();
  const orders = getOrders();
  
  // Calculate actual usage from orders
  const totalUsed = useMemo(() => {
    let used = 0;
    orders.forEach(order => {
      if (order.stoneUsage) {
        order.stoneUsage.forEach((usage: any) => {
          if (usage.stoneType === 'micro' && usage.stoneId === stone.id) {
            used += usage.quantityUsed;
          }
        });
      }
    });
    return used;
  }, [orders, stone.id]);
  
  // Get order-wise usage details
  const orderUsageDetails = useMemo(() => {
    const details: any[] = [];
    orders.forEach(order => {
      if (order.stoneUsage) {
        order.stoneUsage.forEach((usage: any) => {
          if (usage.stoneType === 'micro' && usage.stoneId === stone.id) {
            details.push({
              orderNumber: order.orderNumber,
              orderDate: order.orderDate,
              customerName: order.customerName,
              quantityUsed: usage.quantityUsed,
              orderId: order.id,
            });
          }
        });
      }
    });
    return details.sort((a, b) => new Date(b.orderDate).getTime() - new Date(a.orderDate).getTime());
  }, [orders, stone.id]);

  return (
    <div className="page-panel">
      <div className="page-panel-header">
        <button
          onClick={onBack}
          className="flex items-center gap-1 text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft size={13} />
        </button>
        <Separator orientation="vertical" className="h-4" />
        <span
          className="text-[11px] text-muted-foreground cursor-pointer hover:text-foreground"
          onClick={onBack}
        >
          Stones
        </span>
        <ChevronRight size={10} className="text-muted-foreground/40" />
        <span className="text-[11px] text-muted-foreground">Micro Diamond</span>
        <ChevronRight size={10} className="text-muted-foreground/40" />
        <span className="text-[11px] font-medium">{stone.size}</span>
        <div className="flex-1" />
        <Badge
          variant={stone.isActive ? "default" : "secondary"}
          className="text-[10px] h-4 px-1.5"
        >
          {stone.isActive ? "Active" : "Inactive"}
        </Badge>
        <Button size="sm" className="h-7 text-xs ml-2" onClick={onEdit}>
          <Pencil size={12} className="mr-1" />
          Edit
        </Button>
        <Button size="sm" variant="destructive" className="h-7 text-xs ml-2" onClick={onDelete}>
          <Trash2 size={12} className="mr-1" />
          Delete
        </Button>
      </div>
      <div className="page-panel-body">
        <div className="max-w-3xl mx-auto flex flex-col gap-4">
          {/* Inventory Stats */}
          <div className="grid grid-cols-3 gap-3">
            <div className="card-l1 p-4 flex flex-col gap-1">
              <span className="text-xs text-muted-foreground">Remaining / Total</span>
              <span className="text-xl font-bold text-primary">{stone.quantity || 0} / {stone.totalQuantity || 0}</span>
              <span className="text-[10px] text-muted-foreground">stones</span>
            </div>
            <div className="card-l1 p-4 flex flex-col gap-1">
              <span className="text-xs text-muted-foreground">Used in Orders</span>
              <span className="text-xl font-bold text-destructive cursor-pointer hover:underline" onClick={() => {}}>
                {totalUsed}
              </span>
              <span className="text-[10px] text-muted-foreground">stones</span>
            </div>
            <div className="card-l1 p-4 flex flex-col gap-1">
              <span className="text-xs text-muted-foreground">Total Weight</span>
              <span className="text-xl font-bold">{stone.weight || 0}g</span>
              <span className="text-[10px] text-muted-foreground">grams</span>
            </div>
          </div>

          {/* Order Usage Details */}
          {orderUsageDetails.length > 0 && (
            <div className="card-l1">
              <div className="px-4 py-2.5 border-b border-border bg-muted/30 flex items-center gap-2">
                <FileText size={13} className="text-accent" />
                <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  Order Usage Details
                </span>
              </div>
              <div className="px-4 py-2">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="text-left py-2 text-muted-foreground">Order #</th>
                      <th className="text-left py-2 text-muted-foreground">Customer</th>
                      <th className="text-left py-2 text-muted-foreground">Date</th>
                      <th className="text-right py-2 text-muted-foreground">Used</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orderUsageDetails.map((detail, idx) => (
                      <tr 
                        key={idx} 
                        className="border-b border-border/50 hover:bg-muted/30 cursor-pointer"
                        onClick={() => navigate(`/orders/${detail.orderId}`)}
                      >
                        <td className="py-2 font-medium text-primary hover:underline">{detail.orderNumber}</td>
                        <td className="py-2">{detail.customerName}</td>
                        <td className="py-2 text-muted-foreground">{new Date(detail.orderDate).toLocaleDateString()}</td>
                        <td className="py-2 text-right font-semibold text-destructive">{detail.quantityUsed}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Diamond Details */}
          <div className="card-l1">
            <div className="px-4 py-2.5 border-b border-border bg-muted/30 flex items-center gap-2">
              <Diamond size={13} className="text-primary" />
              <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                Micro Diamond Details
              </span>
            </div>
            <div className="px-4 py-1 text-xs">
              {(
                [
                  ["Size", stone.size],
                  ["Quantity", stone.quantity || 0],
                  ["Weight (grams)", stone.weight || 0],
                  ["Price per 1000", stone.price_per_1000 || 0],
                  ["Status", stone.isActive ? "Active" : "Inactive"],
                  [
                    "Added",
                    stone.created_at ? stone.created_at.slice(0, 10) : "—",
                  ],
                ] as [string, string | number][]
              ).map(([k, v]) => (
                <div
                  key={k}
                  className="grid grid-cols-[150px_1fr] gap-3 py-1.5 border-b border-border/50 last:border-0"
                >
                  <span className="text-muted-foreground text-right">{k}</span>
                  <strong className="font-medium">{v}</strong>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function ADDiamondFormPage({
  stone,
  onSave,
  onCancel,
  selectedShape,
  selectedColor,
}: {
  stone?: any;
  onSave: () => void;
  onCancel: () => void;
  selectedShape?: any;
  selectedColor?: string;
}) {
  const shapes = getADShapes();
  const [restockAmount, setRestockAmount] = useState(0);

  const form = useForm<ADFormValues>({
    resolver: zodResolver(adSchema) as Resolver<ADFormValues>,
    defaultValues: stone
      ? {
          shapeId: stone.shape_id?.toString() || selectedShape?.id?.toString() || "",
          size: stone.size,
          color: stone.color || "",
          quantity: stone.quantity || 0,
          weight: stone.weight || 0,
          pricePerPiece: stone.price_per_piece || 0,
          isActive: stone.isActive !== false,
        }
      : {
          shapeId: selectedShape?.id?.toString() || "",
          color: selectedColor || "",
          isActive: true,
          quantity: 0,
          weight: 0,
          pricePerPiece: 0
        },
  });

  // Form persistence - only for new stones (not when editing)
  const { clearPersistence, markAsDirty } = useFormPersistence('new_ad_diamond', {
    onSave: () => form.getValues(),
    onLoad: (data) => {
      if (!stone) {
        form.reset(data);
      }
    },
    enabled: !stone, // Only enable for new stones
  });

  // Watch form changes to mark as dirty (only for new stones)
  useEffect(() => {
    if (!stone) {
      const subscription = form.watch(() => markAsDirty());
      return () => subscription.unsubscribe();
    }
  }, [form, markAsDirty, stone]);

  // Reset form when stone prop changes (to load fresh data after edit)
  useEffect(() => {
    if (stone) {
      form.reset({
        shapeId: stone.shape_id?.toString() || selectedShape?.id?.toString() || "",
        size: stone.size,
        color: stone.color || "",
        quantity: stone.quantity || 0,
        weight: stone.weight || 0,
        pricePerPiece: stone.price_per_piece || 0,
        isActive: stone.isActive !== false,
      });
    } else {
      form.reset({
        shapeId: selectedShape?.id?.toString() || "",
        color: selectedColor || "",
        isActive: true,
        quantity: 0,
        weight: 0,
        pricePerPiece: 0,
      });
    }
  }, [stone, form, selectedShape, selectedColor]);

  // Keyboard navigation for the form
  const { containerRef: formRef } = useKeyboardNavigation({
    onSubmit: () => form.handleSubmit(onSubmit)(),
    onCancel: onCancel,
    enableEnterNavigation: true,
    enableArrowKeys: true,
  });

  const onSubmit: SubmitHandler<ADFormValues> = async (v) => {
    try {
      // Ensure all numeric values are properly converted
      const quantity = Number(v.quantity) || 0;
      const weight = Number(v.weight) || 0;
      const pricePerPiece = Number(v.pricePerPiece) || 0;
      const restock = Number(restockAmount) || 0;

      // Check for duplicate size+color combination
      const allADDiamonds = getADDiamonds();
      const duplicate = allADDiamonds.find(
        (d) =>
          d.shape_id === parseInt(v.shapeId) &&
          d.size === v.size &&
          d.color === (v.color || "") &&
          d.id !== stone?.id
      );

      if (duplicate) {
        toast.error(`This size and color combination already exists for this shape`);
        return;
      }

      if (stone) {
        // If restocking, add to both quantity and totalQuantity
        const finalQuantity = restock > 0 ? quantity + restock : quantity;
        updateADDiamond(stone.id, {
          shape_id: parseInt(v.shapeId),
          size: v.size,
          color: v.color || stone.color || "",
          quantity: finalQuantity,
          totalQuantity: restock > 0 ? (stone.totalQuantity || quantity) + restock : undefined,
          weight,
          price_per_piece: pricePerPiece,
          isActive: v.isActive,
        });
        toast.success(restock > 0 ? `AD diamond restocked (+${restock})` : "AD diamond updated");
      } else {
        addADDiamond({
          shape_id: parseInt(v.shapeId),
          size: v.size,
          color: v.color || "",
          quantity,
          weight,
          price_per_piece: pricePerPiece,
          isActive: v.isActive,
        });
        toast.success("AD diamond added");
        clearPersistence(); // Clear after successful save (only for new stones)
      }
      onSave();
    } catch (e) {
      toast.error("Failed to save");
      console.error(e);
    }
  };

  return (
    <div className="page-panel">
      <div className="page-panel-header">
        <button
          onClick={() => {
            if (!stone) clearPersistence();
            onCancel();
          }}
          className="flex items-center gap-1 text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft size={13} />
        </button>
        <Separator orientation="vertical" className="h-4" />
        <span
          className="text-[11px] text-muted-foreground cursor-pointer hover:text-foreground"
          onClick={() => {
            if (!stone) clearPersistence();
            onCancel();
          }}
        >
          Stones
        </span>
        <ChevronRight size={10} className="text-muted-foreground/40" />
        <span className="text-[11px] text-muted-foreground">AD Diamond</span>
        <ChevronRight size={10} className="text-muted-foreground/40" />
        <span className="text-[11px] font-medium">
          {stone ? `Edit: ${stone.size}` : "New AD Diamond"}
        </span>
        <div className="flex-1" />
        <Button
          size="sm"
          variant="outline"
          className="h-7 text-xs"
          onClick={() => {
            if (!stone) clearPersistence();
            onCancel();
          }}
        >
          <X size={12} className="mr-1" />
          Cancel
        </Button>
        <Button
          size="sm"
          className="h-7 text-xs"
          onClick={form.handleSubmit(onSubmit)}
        >
          <Check size={12} className="mr-1" />
          {stone ? "Save" : "Add Stone"}
        </Button>
      </div>
      <div className="page-panel-body">
        <Form {...form}>
          <form ref={formRef} onSubmit={(e) => e.preventDefault()} className="max-w-xl mx-auto">
            <div className="card-l1">
              <div className="px-4 py-2.5 border-b border-border bg-muted/30">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  AD Diamond Details
                </span>
              </div>
              <div className="px-4 py-1">
                <FieldRow label="Shape *">
                  <FormField
                    control={form.control}
                    name="shapeId"
                    render={({ field }) => (
                      <FormItem>
                        {selectedShape ? (
                          <div className="h-8 flex items-center text-sm font-medium">
                            {selectedShape.shape}
                          </div>
                        ) : (
                          <Select
                            value={field.value}
                            onValueChange={field.onChange}
                          >
                            <SelectTrigger className="h-8 text-sm" data-kbd-field>
                              <SelectValue placeholder="Select shape" />
                            </SelectTrigger>
                            <SelectContent>
                              {shapes.map((s) => (
                                <SelectItem key={s.id} value={s.id.toString()}>
                                  {s.shape}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        )}
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </FieldRow>
                <FieldRow label="Size *">
                  <FormField
                    control={form.control}
                    name="size"
                    render={({ field }) => (
                      <FormItem>
                        <FormControl>
                          <Input
                            {...field}
                            className="h-8 text-sm"
                            placeholder="e.g. 3×2 mm"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </FieldRow>
                <FieldRow label="Color">
                  <FormField
                    control={form.control}
                    name="color"
                    render={({ field }) => (
                      <FormItem>
                        {selectedColor ? (
                          <div className="h-8 flex items-center text-sm font-medium">
                            {selectedColor}
                          </div>
                        ) : (
                          <FormControl>
                            <Input
                              {...field}
                              placeholder="e.g., D, E, F, VVS"
                              className="h-8 text-sm"
                            />
                          </FormControl>
                        )}
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </FieldRow>
                <FieldRow label="Quantity *">
                  <FormField
                    control={form.control}
                    name="quantity"
                    render={({ field }) => (
                      <FormItem>
                        <FormControl>
                          <Input
                            {...field}
                            type="number"
                            step="1"
                            className="h-8 text-sm"
                            placeholder="Number of stones"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </FieldRow>
                {stone && (
                  <FieldRow label="Restock (Add Stock)">
                    <div className="flex items-center gap-2">
                      <Input
                        type="number"
                        step="1"
                        min="0"
                        value={restockAmount || ""}
                        onChange={(e) => setRestockAmount(Number(e.target.value))}
                        className="h-8 text-sm w-32"
                        placeholder="0"
                      />
                      <span className="text-xs text-muted-foreground">
                        {restockAmount > 0 && (
                          <span className="text-accent font-medium">
                            New total: {(stone.quantity || 0) + Number(restockAmount)} / {(stone.totalQuantity || stone.quantity || 0) + Number(restockAmount)}
                          </span>
                        )}
                      </span>
                    </div>
                  </FieldRow>
                )}
                <FieldRow label="Weight (grams) *">
                  <FormField
                    control={form.control}
                    name="weight"
                    render={({ field }) => (
                      <FormItem>
                        <FormControl>
                          <Input
                            {...field}
                            type="number"
                            step="0.001"
                            className="h-8 text-sm"
                            placeholder="Total weight in grams"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </FieldRow>
                <FieldRow label="Price per Piece">
                  <FormField
                    control={form.control}
                    name="pricePerPiece"
                    render={({ field }) => (
                      <FormItem>
                        <FormControl>
                          <Input
                            {...field}
                            type="number"
                            step="0.01"
                            className="h-8 text-sm"
                            placeholder="Price per piece"
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                </FieldRow>
                <FieldRow label="Active">
                  <FormField
                    control={form.control}
                    name="isActive"
                    render={({ field }) => (
                      <FormItem>
                        <div className="flex items-center gap-2 py-1">
                          <FormControl>
                            <Switch
                              checked={field.value}
                              onCheckedChange={field.onChange}
                            />
                          </FormControl>
                          <Label className="text-xs">
                            {field.value ? "Active" : "Inactive"}
                          </Label>
                        </div>
                      </FormItem>
                    )}
                  />
                </FieldRow>
              </div>
            </div>
          </form>
        </Form>
      </div>
    </div>
  );
}

function ADDetailPage({
  stone,
  onEdit,
  onBack,
  onDelete,
}: {
  stone: any;
  onEdit: () => void;
  onBack: () => void;
  onDelete: () => void;
}) {
  const navigate = useNavigate();
  const orders = getOrders();
  
  // Calculate actual usage from orders
  const totalUsed = useMemo(() => {
    let used = 0;
    orders.forEach(order => {
      if (order.stoneUsage) {
        order.stoneUsage.forEach((usage: any) => {
          if (usage.stoneType === 'ad' && usage.stoneId === stone.id) {
            used += usage.quantityUsed;
          }
        });
      }
    });
    return used;
  }, [orders, stone.id]);
  
  // Get order-wise usage details
  const orderUsageDetails = useMemo(() => {
    const details: any[] = [];
    orders.forEach(order => {
      if (order.stoneUsage) {
        order.stoneUsage.forEach((usage: any) => {
          if (usage.stoneType === 'ad' && usage.stoneId === stone.id) {
            details.push({
              orderNumber: order.orderNumber,
              orderDate: order.orderDate,
              customerName: order.customerName,
              quantityUsed: usage.quantityUsed,
              orderId: order.id,
            });
          }
        });
      }
    });
    return details.sort((a, b) => new Date(b.orderDate).getTime() - new Date(a.orderDate).getTime());
  }, [orders, stone.id]);

  return (
    <div className="page-panel">
      <div className="page-panel-header">
        <button
          onClick={onBack}
          className="flex items-center gap-1 text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft size={13} />
        </button>
        <Separator orientation="vertical" className="h-4" />
        <span
          className="text-[11px] text-muted-foreground cursor-pointer hover:text-foreground"
          onClick={onBack}
        >
          Stones
        </span>
        <ChevronRight size={10} className="text-muted-foreground/40" />
        <span className="text-[11px] text-muted-foreground">AD Diamond</span>
        <ChevronRight size={10} className="text-muted-foreground/40" />
        <span className="text-[11px] font-medium">{stone.shape} - {stone.size}</span>
        <div className="flex-1" />
        <Badge
          variant={stone.isActive ? "default" : "secondary"}
          className="text-[10px] h-4 px-1.5"
        >
          {stone.isActive ? "Active" : "Inactive"}
        </Badge>
        <Button size="sm" className="h-7 text-xs ml-2" onClick={onEdit}>
          <Pencil size={12} className="mr-1" />
          Edit
        </Button>
        <Button size="sm" variant="destructive" className="h-7 text-xs ml-2" onClick={onDelete}>
          <Trash2 size={12} className="mr-1" />
          Delete
        </Button>
      </div>
      <div className="page-panel-body">
        <div className="max-w-3xl mx-auto flex flex-col gap-4">
          {/* Inventory Stats */}
          <div className="grid grid-cols-3 gap-3">
            <div className="card-l1 p-4 flex flex-col gap-1">
              <span className="text-xs text-muted-foreground">Remaining / Total</span>
              <span className="text-xl font-bold text-accent">{stone.quantity || 0} / {stone.totalQuantity || 0}</span>
              <span className="text-[10px] text-muted-foreground">stones</span>
            </div>
            <div className="card-l1 p-4 flex flex-col gap-1">
              <span className="text-xs text-muted-foreground">Used in Orders</span>
              <span className="text-xl font-bold text-destructive cursor-pointer hover:underline" onClick={() => {}}>
                {totalUsed}
              </span>
              <span className="text-[10px] text-muted-foreground">stones</span>
            </div>
            <div className="card-l1 p-4 flex flex-col gap-1">
              <span className="text-xs text-muted-foreground">Total Weight</span>
              <span className="text-xl font-bold">{stone.weight || 0}g</span>
              <span className="text-[10px] text-muted-foreground">grams</span>
            </div>
          </div>

          {/* Order Usage Details */}
          {orderUsageDetails.length > 0 && (
            <div className="card-l1">
              <div className="px-4 py-2.5 border-b border-border bg-muted/30 flex items-center gap-2">
                <FileText size={13} className="text-accent" />
                <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  Order Usage Details
                </span>
              </div>
              <div className="px-4 py-2">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="text-left py-2 text-muted-foreground">Order #</th>
                      <th className="text-left py-2 text-muted-foreground">Customer</th>
                      <th className="text-left py-2 text-muted-foreground">Date</th>
                      <th className="text-right py-2 text-muted-foreground">Used</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orderUsageDetails.map((detail, idx) => (
                      <tr 
                        key={idx} 
                        className="border-b border-border/50 hover:bg-muted/30 cursor-pointer"
                        onClick={() => navigate(`/orders/${detail.orderId}`)}
                      >
                        <td className="py-2 font-medium text-primary hover:underline">{detail.orderNumber}</td>
                        <td className="py-2">{detail.customerName}</td>
                        <td className="py-2 text-muted-foreground">{new Date(detail.orderDate).toLocaleDateString()}</td>
                        <td className="py-2 text-right font-semibold text-destructive">{detail.quantityUsed}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Diamond Details */}
          <div className="card-l1">
            <div className="px-4 py-2.5 border-b border-border bg-muted/30 flex items-center gap-2">
              <Gem size={13} className="text-accent" />
              <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                AD Diamond Details
              </span>
            </div>
            <div className="px-4 py-1 text-xs">
              {(
                [
                  ["Shape", stone.shape],
                  ["Size", stone.size],
                  ["Color", stone.color || "—"],
                  ["Quantity", stone.quantity || 0],
                  ["Weight (grams)", stone.weight || 0],
                  ["Price per Piece", stone.price_per_piece || 0],
                  ["Status", stone.isActive ? "Active" : "Inactive"],
                  [
                    "Added",
                    stone.created_at ? stone.created_at.slice(0, 10) : "—",
                  ],
                ] as [string, string | number][]
              ).map(([k, v]) => (
                <div
                  key={k}
                  className="grid grid-cols-[150px_1fr] gap-3 py-1.5 border-b border-border/50 last:border-0"
                >
                  <span className="text-muted-foreground text-right">{k}</span>
                  <strong className="font-medium">{v}</strong>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Micro List Page ────────────────────────────────────────────────────────────

function MicroListPage({
  onAdd,
  onSelect,
  onBack,
  forceReload,
}: {
  onAdd: () => void;
  onSelect: (s: any) => void;
  onBack: () => void;
  forceReload?: number;
}) {
  const sizes = getMicroDiamonds();
  const [search, setSearch] = useState("");
  const [showRestock, setShowRestock] = useState(false);
  const [selectedStone, setSelectedStone] = useState<any>(null);
  const [restockAmount, setRestockAmount] = useState(0);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return sizes.filter((s) => !q || s.size.toLowerCase().includes(q));
  }, [sizes, search]);

  const handleRestock = () => {
    if (!selectedStone || restockAmount <= 0) {
      toast.error("Please select a stone and enter restock quantity");
      return;
    }

    try {
      const finalQuantity = (selectedStone.quantity || 0) + restockAmount;
      const finalTotalQuantity = (selectedStone.totalQuantity || selectedStone.quantity || 0) + restockAmount;
      
      updateMicroDiamond(selectedStone.id, {
        quantity: finalQuantity,
        totalQuantity: finalTotalQuantity,
      });
      
      toast.success(`Restocked ${restockAmount} ${selectedStone.size} micro diamonds`);
      setShowRestock(false);
      setSelectedStone(null);
      setRestockAmount(0);
      
      // Force reload of the list
      if (forceReload !== undefined) {
        // This will trigger a re-render through the parent component
      }
    } catch (error) {
      console.error("Failed to restock:", error);
      toast.error("Failed to restock micro diamonds");
    }
  };

  return (
    <div className="flex flex-col h-full">
      <PageToolbar
        breadcrumbs={[
          { label: "Stones", onClick: onBack },
          { label: "Micro Diamond" },
        ]}
        title="Micro Diamond Sizes"
        subtitle={`${sizes.length} sizes`}
        actions={
          <div className="flex gap-2">
            <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => setShowRestock(true)}>
              <Plus size={12} className="mr-1" />
              Restock
            </Button>
            <Button size="sm" className="h-7 text-xs" onClick={onAdd}>
              <Plus size={12} className="mr-1" />
              Add Micro Diamond
            </Button>
          </div>
        }
      />
      
      {/* Restock Dialog */}
      {showRestock && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="card-l1 p-6 w-full max-w-md">
            <h3 className="text-sm font-semibold mb-4">Restock Micro Diamonds</h3>
            
            <div className="space-y-4">
              <div>
                <label className="text-xs text-muted-foreground mb-2 block">Select Stone Size</label>
                <Select value={selectedStone?.id || ""} onValueChange={(value) => {
                  const stone = sizes.find(s => s.id === value);
                  setSelectedStone(stone);
                }}>
                  <SelectTrigger className="h-8 text-sm" data-kbd-field>
                    <SelectValue placeholder="Select stone size" />
                  </SelectTrigger>
                  <SelectContent>
                    {sizes.map((s) => (
                      <SelectItem key={s.id} value={s.id}>
                        {s.size} {s.color ? `(${s.color})` : ''} (Stock: {s.quantity || 0} / {s.totalQuantity || 0})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              <div>
                <label className="text-xs text-muted-foreground mb-2 block">Restock Quantity</label>
                <Input
                  type="number"
                  min="1"
                  step="1"
                  value={restockAmount || ""}
                  onChange={(e) => setRestockAmount(Number(e.target.value))}
                  placeholder="Enter quantity to add"
                  className="h-8 text-sm"
                />
                {selectedStone && restockAmount > 0 && (
                  <div className="mt-2 text-xs text-accent font-medium">
                    New total: {(selectedStone.quantity || 0) + restockAmount} / {(selectedStone.totalQuantity || selectedStone.quantity || 0) + restockAmount}
                  </div>
                )}
              </div>
            </div>
            
            <div className="flex gap-2 justify-end mt-6">
              <Button
                size="sm"
                variant="outline"
                className="h-7 text-xs"
                onClick={() => {
                  setShowRestock(false);
                  setSelectedStone(null);
                  setRestockAmount(0);
                }}
              >
                Cancel
              </Button>
              <Button size="sm" className="h-7 text-xs" onClick={handleRestock}>
                Restock
              </Button>
            </div>
          </div>
        </div>
      )}
      <div className="erp-toolbar border-b border-border bg-background">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search size…"
          className="w-60 h-7 text-xs"
        />
        <span className="ml-auto text-xs text-muted-foreground">
          {filtered.length} size{filtered.length !== 1 ? "s" : ""}
        </span>
      </div>
      <div className="erp-content">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 p-4">
          {filtered.length === 0 ? (
            <div className="col-span-full py-16 text-center text-sm text-muted-foreground">
              {search ? "No sizes match." : "No micro diamonds yet."}
            </div>
          ) : (
            filtered.map((s) => (
              <div
                key={s.id}
                className="card-l1 p-4 cursor-pointer hover:border-primary/50 transition-colors"
                onClick={() => onSelect(s)}
              >
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                    <Diamond size={18} className="text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-sm text-primary hover:underline truncate">
                      {s.size}
                    </div>
                    <div className="grid grid-cols-2 gap-2 mt-2 text-xs">
                      <div>
                        <span className="text-muted-foreground">Stock:</span>
                        <span className="font-semibold ml-1">{s.quantity || 0} / {s.totalQuantity || 0}</span>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Weight:</span>
                        <span className="font-semibold ml-1">{s.weight || 0}g</span>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Price/1k:</span>
                        <span className="font-semibold ml-1">₹{s.price_per_1000 || 0}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

function ADShapesPage({
  onAdd,
  onSelect,
  onBack,
  forceReload,
}: {
  onAdd: () => void;
  onSelect: (s: any) => void;
  onBack: () => void;
  forceReload?: number;
}) {
  const shapes = getADShapes();
  const [search, setSearch] = useState("");
  const [showAddShape, setShowAddShape] = useState(false);
  const [showRestock, setShowRestock] = useState(false);
  const [newShapeName, setNewShapeName] = useState("");
  
  // Restock state
  const [restockShape, setRestockShape] = useState<any>(null);
  const [restockSize, setRestockSize] = useState<any>(null);
  const [restockColor, setRestockColor] = useState("");
  const [restockQuantity, setRestockQuantity] = useState(0);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return shapes.filter((s) => !q || s.shape.toLowerCase().includes(q));
  }, [shapes, search]);

  const handleAddShape = () => {
    if (!newShapeName.trim()) {
      toast.error("Shape name is required");
      return;
    }
    addADShape(newShapeName.trim());
    toast.success("Shape added successfully");
    setNewShapeName("");
    setShowAddShape(false);
  };

  const handleDeleteShape = (shapeId: number) => {
    if (!confirm("Are you sure you want to delete this shape? All AD diamonds with this shape will also be deleted.")) return;
    deleteADShape(shapeId);
    toast.success("Shape deleted successfully");
  };

  const handleRestock = () => {
    if (!restockShape || !restockSize || restockQuantity <= 0) {
      toast.error("Please select shape, size, color and enter restock quantity");
      return;
    }

    try {
      const finalQuantity = (restockSize.quantity || 0) + restockQuantity;
      const finalTotalQuantity = (restockSize.totalQuantity || restockSize.quantity || 0) + restockQuantity;
      
      updateADDiamond(restockSize.id, {
        quantity: finalQuantity,
        totalQuantity: finalTotalQuantity,
      });
      
      toast.success(`Restocked ${restockQuantity} ${restockSize.size} ${restockShape.shape} (${restockColor || 'N/A'}) diamonds`);
      setShowRestock(false);
      setRestockShape(null);
      setRestockSize(null);
      setRestockColor("");
      setRestockQuantity(0);
      
      // Force reload by incrementing a counter or calling the parent
      if (forceReload !== undefined) {
        // Parent component will need to handle this
      }
    } catch (error) {
      console.error("Failed to restock:", error);
      toast.error("Failed to restock AD diamonds");
    }
  };

  const shapesForRestock = shapes;
  const sizesForRestock = restockShape ? getADDiamonds().filter((d) => d.shape_id === restockShape.id) : [];
  const colorsForRestock = sizesForRestock.length > 0 ? [...new Set(sizesForRestock.map(s => s.color).filter(Boolean))] : [];
  
  // Filter sizes by selected color - if color is selected, only show sizes with that color
  const filteredSizesForRestock = restockColor 
    ? sizesForRestock.filter(s => s.color === restockColor)
    : sizesForRestock;
  
  // If color is selected but no matching size found, reset restockSize
  useEffect(() => {
    if (restockColor && restockSize && restockSize.color !== restockColor) {
      setRestockSize(null);
    }
  }, [restockColor, restockSize]);

  return (
    <div className="flex flex-col h-full">
      <PageToolbar
        breadcrumbs={[
          { label: "Stones", onClick: onBack },
          { label: "AD Diamond" },
        ]}
        title="AD Diamond Shapes"
        subtitle={`${shapes.length} shapes`}
        actions={
          <div className="flex gap-2">
            <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => setShowRestock(true)}>
              <Plus size={12} className="mr-1" />
              Restock
            </Button>
            <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => setShowAddShape(true)}>
              <Plus size={12} className="mr-1" />
              Add Shape
            </Button>
            <Button size="sm" className="h-7 text-xs" onClick={onAdd}>
              <Plus size={12} className="mr-1" />
              Add AD Diamond
            </Button>
          </div>
        }
      />
      
      {/* Restock Dialog */}
      {showRestock && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="card-l1 p-6 w-full max-w-md">
            <h3 className="text-sm font-semibold mb-4">Restock AD Diamonds</h3>
            
            <div className="space-y-4">
              <div>
                <label className="text-xs text-muted-foreground mb-2 block">1. Select Shape</label>
                <Select value={restockShape?.id?.toString() || ""} onValueChange={(value) => {
                  const shape = shapes.find(s => s.id.toString() === value);
                  setRestockShape(shape);
                  setRestockSize(null);
                  setRestockColor("");
                }}>
                  <SelectTrigger className="h-8 text-sm" data-kbd-field>
                    <SelectValue placeholder="Select shape" />
                  </SelectTrigger>
                  <SelectContent>
                    {shapes.length === 0 ? (
                      <div className="px-3 py-2 text-sm text-muted-foreground">No shapes available</div>
                    ) : (
                      shapes.map((s) => (
                        <SelectItem key={s.id} value={s.id.toString()}>
                          {s.shape}
                        </SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
              </div>
              
              {restockShape && (
                <div>
                  <label className="text-xs text-muted-foreground mb-2 block">2. Select Size</label>
                  <Select value={restockSize?.id?.toString() || ""} onValueChange={(value) => {
                    const size = filteredSizesForRestock.find(s => s.id.toString() === value);
                    setRestockSize(size);
                    setRestockColor("");
                  }}>
                    <SelectTrigger className="h-8 text-sm" data-kbd-field>
                      <SelectValue placeholder="Select size" />
                    </SelectTrigger>
                  <SelectContent>
                    {filteredSizesForRestock.length === 0 ? (
                      <div className="px-3 py-2 text-sm text-muted-foreground">No sizes available for this shape</div>
                    ) : (
                      filteredSizesForRestock.map((s) => (
                        <SelectItem key={s.id} value={s.id.toString()}>
                          {s.size} {s.color ? `(${s.color})` : ''} (Stock: {s.quantity || 0})
                        </SelectItem>
                      ))
                    )}
                  </SelectContent>
                  </Select>
                </div>
              )}
              
              {restockShape && colorsForRestock.length > 0 && (
                <div>
                  <label className="text-xs text-muted-foreground mb-2 block">3. Select Color</label>
                  <Select value={restockColor || ""} onValueChange={setRestockColor}>
                    <SelectTrigger className="h-8 text-sm" data-kbd-field>
                      <SelectValue placeholder="Select color" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="">All Colors</SelectItem>
                      {colorsForRestock.map((color) => (
                        <SelectItem key={color} value={color}>
                          {color}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
              
              <div>
                <label className="text-xs text-muted-foreground mb-2 block">Restock Quantity</label>
                <Input
                  type="number"
                  min="1"
                  step="1"
                  value={restockQuantity || ""}
                  onChange={(e) => setRestockQuantity(Number(e.target.value))}
                  placeholder="Enter quantity to add"
                  className="h-8 text-sm"
                />
                {restockSize && restockQuantity > 0 && (
                  <div className="mt-2 text-xs text-accent font-medium">
                    New total: {(restockSize.quantity || 0) + restockQuantity} / {(restockSize.totalQuantity || restockSize.quantity || 0) + restockQuantity}
                  </div>
                )}
              </div>
            </div>
            
            <div className="flex gap-2 justify-end mt-6">
              <Button
                size="sm"
                variant="outline"
                className="h-7 text-xs"
                onClick={() => {
                  setShowRestock(false);
                  setRestockShape(null);
                  setRestockSize(null);
                  setRestockColor("");
                  setRestockQuantity(0);
                }}
              >
                Cancel
              </Button>
              <Button size="sm" className="h-7 text-xs" onClick={handleRestock}>
                Restock
              </Button>
            </div>
          </div>
        </div>
      )}
      <div className="erp-content">
        {/* Add Shape Dialog */}
        {showAddShape && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="card-l1 p-6 w-full max-w-md">
              <h3 className="text-sm font-semibold mb-4">Add New AD Diamond Shape</h3>
              <Input
                value={newShapeName}
                onChange={(e) => setNewShapeName(e.target.value)}
                placeholder="Enter shape name (e.g., Radiant, Asscher)"
                className="h-8 text-sm mb-4"
                autoFocus
              />
              <div className="flex gap-2 justify-end">
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 text-xs"
                  onClick={() => {
                    setShowAddShape(false);
                    setNewShapeName("");
                  }}
                >
                  Cancel
                </Button>
                <Button size="sm" className="h-7 text-xs" onClick={handleAddShape}>
                  Add Shape
                </Button>
              </div>
            </div>
          </div>
        )}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 p-4">
          {shapes.length === 0 ? (
            <div className="col-span-full py-16 text-center text-sm text-muted-foreground">
              No AD diamond shapes yet. Click "Add Shape" to create one.
            </div>
          ) : (
            shapes.map((s) => (
              <div
                key={s.id}
                className="card-l1 p-4 cursor-pointer hover:border-accent/50 transition-colors group"
              >
                <div className="flex items-center gap-3" onClick={() => onSelect(s)}>
                  <div className="w-10 h-10 rounded-lg bg-accent/10 flex items-center justify-center shrink-0">
                    <Gem size={18} className="text-accent" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-sm text-accent hover:underline truncate">
                      {s.shape}
                    </div>
                  </div>
                  <ChevronRight size={14} className="text-muted-foreground" />
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteShape(s.id);
                  }}
                  className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity p-1 text-destructive hover:text-destructive/80"
                >
                  <Trash2 size={12} />
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

// ── AD Colors Page ───────────────────────────────────────────────────────
function ADColorsPage({
  shape,
  onAdd,
  onSelect,
  onBack,
  forceReload,
}: {
  shape: any;
  onAdd: () => void;
  onSelect: (color: string) => void;
  onBack: () => void;
  forceReload?: number;
}) {
  const allADDiamonds = getADDiamonds();
  const diamonds = allADDiamonds.filter((d) => d.shape_id === shape.id);
  
  // Get unique colors for this shape
  const colors = useMemo(() => {
    const colorSet = new Set<string>();
    diamonds.forEach((d) => {
      if (d.color && d.color.trim()) {
        colorSet.add(d.color.trim());
      }
    });
    return Array.from(colorSet).sort();
  }, [diamonds]);

  const [search, setSearch] = useState("");
  const [showAddColor, setShowAddColor] = useState(false);
  const [newColorName, setNewColorName] = useState("");

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return colors.filter((c) => !q || c.toLowerCase().includes(q));
  }, [colors, search]);

  const handleAddColor = () => {
    if (!newColorName.trim()) {
      toast.error("Please enter a color name");
      return;
    }
    if (colors.includes(newColorName.trim())) {
      toast.error("This color already exists");
      return;
    }
    onSelect(newColorName.trim());
    setShowAddColor(false);
    setNewColorName("");
  };

  return (
    <div className="flex flex-col h-full">
      <PageToolbar
        breadcrumbs={[
          { label: "Stones", onClick: onBack },
          { label: "AD Diamond", onClick: onBack },
          { label: shape.shape },
        ]}
        title={`${shape.shape} Colors`}
        subtitle={`${colors.length} colors`}
        actions={
          <Button size="sm" className="h-7 text-xs" onClick={() => setShowAddColor(true)}>
            <Plus size={12} className="mr-1" />
            Add Color
          </Button>
        }
      />

      {/* Add Color Dialog */}
      {showAddColor && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="card-l1 p-6 w-full max-w-md">
            <h3 className="text-sm font-semibold mb-4">Add New Color</h3>
            <Input
              value={newColorName}
              onChange={(e) => setNewColorName(e.target.value)}
              placeholder="Enter color name (e.g., Red, Blue, Green)"
              className="h-8 text-sm mb-4"
              autoFocus
            />
            <div className="flex gap-2 justify-end">
              <Button
                size="sm"
                variant="outline"
                className="h-7 text-xs"
                onClick={() => {
                  setShowAddColor(false);
                  setNewColorName("");
                }}
              >
                Cancel
              </Button>
              <Button size="sm" className="h-7 text-xs" onClick={handleAddColor}>
                Add Color
              </Button>
            </div>
          </div>
        </div>
      )}

      <div className="erp-toolbar border-b border-border bg-background">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search colors…"
          className="w-56 h-7 text-xs"
        />
        <span className="ml-auto text-xs text-muted-foreground">
          {filtered.length} color{filtered.length !== 1 ? "s" : ""}
        </span>
      </div>

      <div className="erp-content">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 p-4">
          {filtered.length === 0 ? (
            <div className="col-span-full py-16 text-center text-sm text-muted-foreground">
              {search ? "No colors match your search." : "No colors yet for this shape. Click \"Add Color\" to create one."}
            </div>
          ) : (
            filtered.map((color) => (
              <div
                key={color}
                className="card-l1 p-4 cursor-pointer hover:border-accent/50 transition-colors group"
                onClick={() => onSelect(color)}
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-accent/20 to-accent/5 flex items-center justify-center shrink-0">
                    <Gem size={18} className="text-accent" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-sm text-primary truncate">
                      {color}
                    </div>
                    <div className="text-xs text-muted-foreground mt-1">
                      {diamonds.filter((d) => d.color === color).length} sizes
                    </div>
                  </div>
                  <ChevronRight size={14} className="text-muted-foreground" />
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

function ADSizesPage({
  shape,
  color,
  onAdd,
  onSelect,
  onBack,
  forceReload,
}: {
  shape: any;
  color?: string;
  onAdd: () => void;
  onSelect: (size: any) => void;
  onBack: () => void;
  forceReload?: number;
}) {
  const allADDiamonds = getADDiamonds();
  const sizes = allADDiamonds.filter((d) => 
    d.shape_id === shape.id && (!color || d.color === color)
  );
  const [search, setSearch] = useState("");
  const [showRestock, setShowRestock] = useState(false);
  const [selectedStone, setSelectedStone] = useState<any>(null);
  const [restockAmount, setRestockAmount] = useState(0);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return sizes.filter((s) => !q || s.size.toLowerCase().includes(q));
  }, [sizes, search]);

  const handleAdd = () => {
    onAdd();
  };

  const handleRestock = () => {
    if (!selectedStone || restockAmount <= 0) {
      toast.error("Please select a stone and enter restock quantity");
      return;
    }

    try {
      const finalQuantity = (selectedStone.quantity || 0) + restockAmount;
      const finalTotalQuantity = (selectedStone.totalQuantity || selectedStone.quantity || 0) + restockAmount;
      
      updateADDiamond(selectedStone.id, {
        quantity: finalQuantity,
        totalQuantity: finalTotalQuantity,
      });
      
      toast.success(`Restocked ${restockAmount} ${selectedStone.size} ${shape.shape} diamonds`);
      setShowRestock(false);
      setSelectedStone(null);
      setRestockAmount(0);
      
      // Force reload of the list
      if (forceReload !== undefined) {
        // This will trigger a re-render through the parent component
      }
    } catch (error) {
      console.error("Failed to restock:", error);
      toast.error("Failed to restock AD diamonds");
    }
  };

  return (
    <div className="flex flex-col h-full">
      <PageToolbar
        breadcrumbs={[
          { label: "Stones", onClick: onBack },
          { label: "AD Diamond", onClick: onBack },
          { label: shape.shape },
          ...(color ? [{ label: color }] : []),
        ]}
        title={`${color ? `${color} - ` : ""}${shape.shape} Sizes`}
        subtitle={`${sizes.length} sizes`}
        actions={
          <div className="flex gap-2">
            <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => setShowRestock(true)}>
              <Plus size={12} className="mr-1" />
              Restock
            </Button>
            <Button size="sm" className="h-7 text-xs" onClick={handleAdd}>
              <Plus size={12} className="mr-1" />
              Add AD Diamond
            </Button>
          </div>
        }
      />
      
      {/* Restock Dialog */}
      {showRestock && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="card-l1 p-6 w-full max-w-md">
            <h3 className="text-sm font-semibold mb-4">Restock AD Diamonds</h3>
            
            <div className="space-y-4">
              <div>
                <label className="text-xs text-muted-foreground mb-2 block">Select Stone Size</label>
                <Select value={selectedStone?.id || ""} onValueChange={(value) => {
                  const stone = sizes.find(s => s.id === value);
                  setSelectedStone(stone);
                }}>
                  <SelectTrigger className="h-8 text-sm" data-kbd-field>
                    <SelectValue placeholder="Select stone size" />
                  </SelectTrigger>
                  <SelectContent>
                    {sizes.map((s) => (
                      <SelectItem key={s.id} value={s.id}>
                        {s.size} {s.color ? `(${s.color})` : ''} (Stock: {s.quantity || 0} / {s.totalQuantity || 0})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              <div>
                <label className="text-xs text-muted-foreground mb-2 block">Restock Quantity</label>
                <Input
                  type="number"
                  min="1"
                  step="1"
                  value={restockAmount || ""}
                  onChange={(e) => setRestockAmount(Number(e.target.value))}
                  placeholder="Enter quantity to add"
                  className="h-8 text-sm"
                />
                {selectedStone && restockAmount > 0 && (
                  <div className="mt-2 text-xs text-accent font-medium">
                    New total: {(selectedStone.quantity || 0) + restockAmount} / {(selectedStone.totalQuantity || selectedStone.quantity || 0) + restockAmount}
                  </div>
                )}
              </div>
            </div>
            
            <div className="flex gap-2 justify-end mt-6">
              <Button
                size="sm"
                variant="outline"
                className="h-7 text-xs"
                onClick={() => {
                  setShowRestock(false);
                  setSelectedStone(null);
                  setRestockAmount(0);
                }}
              >
                Cancel
              </Button>
              <Button size="sm" className="h-7 text-xs" onClick={handleRestock}>
                Restock
              </Button>
            </div>
          </div>
        </div>
      )}
      <div className="erp-toolbar border-b border-border bg-background">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search size…"
          className="w-60 h-7 text-xs"
        />
        <span className="ml-auto text-xs text-muted-foreground">
          {filtered.length} size{filtered.length !== 1 ? "s" : ""}
        </span>
      </div>
      <div className="erp-content">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 p-4">
          {filtered.length === 0 ? (
            <div className="col-span-full py-16 text-center text-sm text-muted-foreground">
              {search ? "No sizes match." : `No ${shape.shape} diamonds yet.`}
            </div>
          ) : (
            filtered.map((s) => (
              <div
                key={s.id}
                className="card-l1 p-4 cursor-pointer hover:border-accent/50 transition-colors"
                onClick={() => onSelect(s)}
              >
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-lg bg-accent/10 flex items-center justify-center shrink-0">
                    <Gem size={18} className="text-accent" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-sm text-accent hover:underline truncate">
                      {s.size} {s.color ? `(${s.color})` : ''}
                    </div>
                    <div className="grid grid-cols-2 gap-2 mt-2 text-xs">
                      <div>
                        <span className="text-muted-foreground">Stock:</span>
                        <span className="font-semibold ml-1">{s.quantity || 0} / {s.totalQuantity || 0}</span>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Weight:</span>
                        <span className="font-semibold ml-1">{s.weight || 0}g</span>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Price/pc:</span>
                        <span className="font-semibold ml-1">₹{s.price_per_piece || 0}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

// ── Landing: two big cards ─────────────────────────────────────────────────────

function StonesLanding({
  onMicro,
  onAD,
}: {
  onMicro: () => void;
  onAD: () => void;
}) {
  const microCount = getMicroDiamonds().length;
  const adCount = getADShapes().length;

  return (
    <div className="flex flex-col h-full">
      <PageToolbar
        breadcrumbs={[{ label: "Stones" }]}
        title="Stone Master"
        subtitle="Select type to manage"
      />
      <div className="erp-content flex items-start justify-center pt-12">
        <div className="grid grid-cols-2 gap-6 w-full max-w-2xl">
          {/* Micro Diamond card */}
          <button
            onClick={onMicro}
            className="card-l1 text-left p-0 hover:border-primary/50 hover:shadow-md transition-all cursor-pointer focus:outline-none rounded-lg"
          >
            <div className="p-6 flex flex-col gap-4">
              <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                <Diamond size={24} className="text-primary" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-foreground">
                  Micro Diamond
                </h2>
                <p className="text-xs text-muted-foreground mt-1">
                  Small accent stones, round cuts, micro-pavé settings
                </p>
              </div>
              <div className="flex items-center gap-2 text-xs text-muted-foreground pt-1 border-t border-border">
                <span className="font-bold text-foreground text-sm">
                  {microCount}
                </span>{" "}
                stones in master
                <ChevronRight size={12} className="ml-auto" />
              </div>
            </div>
          </button>

          {/* AD Diamond card */}
          <button
            onClick={onAD}
            className="card-l1 text-left p-0 hover:border-accent/50 hover:shadow-md transition-all cursor-pointer focus:outline-none rounded-lg"
          >
            <div className="p-6 flex flex-col gap-4">
              <div className="w-12 h-12 rounded-xl bg-accent/10 flex items-center justify-center">
                <Gem size={24} className="text-accent" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-foreground">
                  AD Diamond
                </h2>
                <p className="text-xs text-muted-foreground mt-1">
                  American diamond, larger stones, oval / pear cuts
                </p>
              </div>
              <div className="flex items-center gap-2 text-xs text-muted-foreground pt-1 border-t border-border">
                <span className="font-bold text-foreground text-sm">
                  {adCount}
                </span>{" "}
                stones in master
                <ChevronRight size={12} className="ml-auto" />
              </div>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}

export default function StonesPage() {
  const [view, setView] = useState<ViewMode>("landing");
  const [selectedMicro, setSelectedMicro] = useState<any>(undefined);
  const [selectedAD, setSelectedAD] = useState<any>(undefined);
  const [selectedShape, setSelectedShape] = useState<any>(undefined);
  const [selectedColor, setSelectedColor] = useState<string | undefined>(undefined);
  const [reloadCounter, setReloadCounter] = useState(0);

  const handleSavedMicro = () => {
    setReloadCounter(c => c + 1);
    setView("micro-list");
  };
  const handleSavedAD = () => {
    setReloadCounter(c => c + 1);
    setView("ad-sizes");
  };

  const handleDeleteMicro = async () => {
    if (!selectedMicro) return;
    if (!confirm('Are you sure you want to delete this micro diamond?')) return;
    try {
      deleteMicroDiamond(selectedMicro.id);
      toast.success('Micro diamond deleted');
      setSelectedMicro(undefined);
      setReloadCounter(c => c + 1);
      setView('micro-list');
    } catch (error) {
      console.error('Failed to delete micro diamond:', error);
      toast.error('Failed to delete micro diamond');
    }
  };

  const handleDeleteAD = async () => {
    if (!selectedAD) return;
    if (!confirm('Are you sure you want to delete this AD diamond?')) return;
    try {
      deleteADDiamond(selectedAD.id);
      toast.success('AD diamond deleted');
      setSelectedAD(undefined);
      setReloadCounter(c => c + 1);
      setView('ad-sizes');
    } catch (error) {
      console.error('Failed to delete AD diamond:', error);
      toast.error('Failed to delete AD diamond');
    }
  };

  if (view === "micro-add")
    return (
      <MicroDiamondFormPage
        onSave={handleSavedMicro}
        onCancel={() => setView("micro-list")}
      />
    );
  if (view === "micro-edit")
    return (
      <MicroDiamondFormPage
        stone={getMicroDiamonds().find((s) => s.id === selectedMicro?.id) ?? selectedMicro}
        onSave={handleSavedMicro}
        onCancel={() => setView("micro-detail")}
      />
    );
  if (view === "micro-detail" && selectedMicro)
    return (
      <MicroDetailPage
        stone={selectedMicro}
        onEdit={() => setView("micro-edit")}
        onBack={() => setView("micro-list")}
        onDelete={handleDeleteMicro}
      />
    );
  if (view === "ad-add")
    return (
      <ADDiamondFormPage
        selectedShape={selectedShape}
        selectedColor={selectedColor}
        onSave={handleSavedAD}
        onCancel={() => selectedColor ? setView("ad-sizes") : selectedShape ? setView("ad-colors") : setView("ad-shapes")}
      />
    );
  if (view === "ad-edit")
    return (
      <ADDiamondFormPage
        stone={getADDiamonds().find((s) => s.id === selectedAD?.id) ?? selectedAD}
        selectedShape={selectedShape}
        selectedColor={selectedColor}
        onSave={handleSavedAD}
        onCancel={() => setView("ad-detail")}
      />
    );
  if (view === "ad-detail" && selectedAD)
    return (
      <ADDetailPage
        stone={selectedAD}
        onEdit={() => setView("ad-edit")}
        onBack={() => setView("ad-sizes")}
        onDelete={handleDeleteAD}
      />
    );
  if (view === "micro-list")
    return (
      <MicroListPage
        forceReload={reloadCounter}
        onAdd={() => setView("micro-add")}
        onSelect={(s) => {
          setSelectedMicro(s);
          setView("micro-detail");
        }}
        onBack={() => setView("landing")}
      />
    );
  if (view === "ad-shapes")
    return (
      <ADShapesPage
        forceReload={reloadCounter}
        onAdd={() => {
          setSelectedShape(undefined);
          setSelectedColor(undefined);
          setView("ad-add");
        }}
        onSelect={(s) => {
          setSelectedShape(s);
          setSelectedColor(undefined);
          setView("ad-colors");
        }}
        onBack={() => setView("landing")}
      />
    );
  if (view === "ad-colors" && selectedShape)
    return (
      <ADColorsPage
        shape={selectedShape}
        forceReload={reloadCounter}
        onAdd={() => {
          setSelectedColor(undefined);
          setView("ad-add");
        }}
        onSelect={(color) => {
          setSelectedColor(color);
          setView("ad-sizes");
        }}
        onBack={() => setView("ad-shapes")}
      />
    );
  if (view === "ad-sizes" && selectedShape)
    return (
      <ADSizesPage
        shape={selectedShape}
        color={selectedColor}
        forceReload={reloadCounter}
        onAdd={() => setView("ad-add")}
        onSelect={(s) => {
          setSelectedAD(s);
          setView("ad-detail");
        }}
        onBack={() => selectedColor ? setView("ad-colors") : setView("ad-shapes")}
      />
    );

  return (
    <StonesLanding
      onMicro={() => setView("micro-list")}
      onAD={() => setView("ad-shapes")}
    />
  );
}

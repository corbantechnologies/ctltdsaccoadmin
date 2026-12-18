"use client";

import { Button } from "@/components/ui/button";
import { Plus, Trash2, Save, Settings2, ShieldAlert } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import useAxiosAuth from "@/hooks/authentication/useAxiosAuth";
import { bulkCreateLoanProducts } from "@/services/loanproducts";
import { useFetchGLAccounts } from "@/hooks/glaccounts/actions";
import React, { useState } from "react";
import toast from "react-hot-toast";

import { GLAccountOptions } from "@/components/glaccounts/GLAccountItems";
import { Formik } from "formik";
import RepaymentRules, { REPAYMENT_RULE_DEFAULTS } from "@/components/loanproducts/RepaymentRules";
import InsuranceFields, { INSURANCE_DEFAULTS, insurancePayload } from "@/components/loanproducts/InsuranceFields";

const EXTRA_KEYS = [...Object.keys(REPAYMENT_RULE_DEFAULTS), ...Object.keys(INSURANCE_DEFAULTS)];

// Pushes a row's Formik values back to the batch list.
function SyncUp({ values, onChange }) {
    React.useEffect(() => {
        onChange(values);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [JSON.stringify(values)]);
    return null;
}

// The single form's sections, reused for one batch row so both forms offer the same settings.
function RowExtras({ product, glAccounts, isLoadingGL, onChange }) {
    const initial = {};
    EXTRA_KEYS.forEach((k) => { initial[k] = product[k]; });
    return (
        <Formik initialValues={{ ...initial, interest_method: product.interest_method, interest_rate: product.interest_rate }} onSubmit={() => {}}>
            {({ values, setFieldValue }) => {
                const merged = { ...values, interest_method: product.interest_method, interest_rate: product.interest_rate };
                return (
                    <div className="space-y-6">
                        <SyncUp
                            values={values}
                            onChange={(v) => {
                                const picked = {};
                                EXTRA_KEYS.forEach((k) => { picked[k] = v[k]; });
                                onChange(picked);
                            }}
                        />
                        <RepaymentRules values={merged} setFieldValue={setFieldValue} />
                        <InsuranceFields values={merged} setFieldValue={setFieldValue} glAccounts={glAccounts} isLoadingGL={isLoadingGL} />
                    </div>
                );
            }}
        </Formik>
    );
}

function BulkLoanProductCreate({ onBatchSuccess }) {
    const [loading, setLoading] = useState(false);
    const token = useAxiosAuth();
    const { data: glAccounts, isLoading: isLoadingGL } = useFetchGLAccounts();
    const [expandedRows, setExpandedRows] = useState({ 0: true });

    const emptyProduct = {
        name: "",
        interest_method: "Flat",
        interest_rate: 0,
        processing_fee_type: "Percentage",
        processing_fee: 0,
        processing_fee_fixed_amount: 0,
        is_onboarding_only: false,
        gl_principal_asset: "",
        gl_interest_revenue: "",
        gl_penalty_revenue: "",
        gl_processing_fee_revenue: "",
        min_principal_amount: "",
        max_principal_amount: "",
        min_term_months: "",
        max_term_months: "",
        rule_savings_multiplier_enabled: false,
        max_savings_multiplier: 3.0,
        rule_first_time_applicant_enabled: false,
        first_time_max_savings_percent: 80.0,
        first_time_max_principal: "",
        first_time_min_membership_days: 0,
        rule_min_membership_days_enabled: false,
        min_membership_days: 0,
        rule_max_active_loans_enabled: false,
        max_active_loans: 1,
        ...REPAYMENT_RULE_DEFAULTS,
        ...INSURANCE_DEFAULTS,
    };

    // Each row gets its own key so removing one does not mix up the others' settings.
    const newRow = () => ({ ...emptyProduct, limit_saving_types: [], limit_fee_types: [], _key: `${Date.now()}-${Math.random()}` });
    const [products, setProducts] = useState(() => [newRow()]);

    const handleInputChange = (index, field, value) => {
        const newProducts = [...products];
        newProducts[index][field] = value;
        setProducts(newProducts);
    };

    // Merge the shared sections' values into one row.
    const replaceProduct = (index, vals) => {
        setProducts((prev) => prev.map((p, i) => (i === index ? { ...p, ...vals } : p)));
    };

    const toggleRow = (index) => {
        setExpandedRows(prev => ({
            ...prev,
            [index]: !prev[index]
        }));
    };

    const addProduct = () => {
        if (products.length < 15) {
            const nextIdx = products.length;
            setProducts([...products, newRow()]);
            setExpandedRows(prev => ({ ...prev, [nextIdx]: true }));
        }
    };

    const removeProduct = (indexToRemove) => {
        setProducts(products.filter((_, index) => index !== indexToRemove));
        // Recalculate expanded rows map
        const newExpanded = {};
        products.filter((_, index) => index !== indexToRemove).forEach((_, idx) => {
            newExpanded[idx] = true;
        });
        setExpandedRows(newExpanded);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            setLoading(true);

            // Validate names and method
            const invalidRow = products.find(p => !p.name || !p.interest_method || !p.gl_principal_asset);
            if (invalidRow) {
                toast.error("All rows must have a Name, Interest Method, and Principal GL Account.");
                setLoading(false);
                return;
            }

            const optionalNumeric = [
                "min_principal_amount",
                "max_principal_amount",
                "min_term_months",
                "max_term_months",
                "first_time_max_principal",
            ];
            const sanitizedProducts = products.map(p => {
                const { _key, ...rest } = p;
                const item = insurancePayload({ ...rest });
                // Number boxes keep what was typed (so they can be cleared); empty counts as 0 here.
                ["interest_rate", "processing_fee", "processing_fee_fixed_amount", "max_savings_multiplier",
                 "first_time_max_savings_percent", "first_time_min_membership_days", "min_membership_days", "max_active_loans"].forEach((f) => {
                    item[f] = item[f] === "" || item[f] === undefined || item[f] === null ? 0 : Number(item[f]);
                });
                optionalNumeric.forEach(field => {
                    if (item[field] === "" || item[field] === undefined) {
                        item[field] = null;
                    } else if (item[field] !== null) {
                        item[field] = Number(item[field]);
                    }
                });
                return item;
            });

            const result = await bulkCreateLoanProducts({ loan_products: sanitizedProducts }, token);
            const body = result?.data ?? result;
            if (body?.error_count > 0) {
                toast.error(`${body.success_count} created, ${body.error_count} refused: ${body.errors?.[0]?.error || "see the rows"}`);
            } else {
                toast.success("Loan Products created successfully!");
            }

            // Reset state
            setProducts([newRow()]);
            setExpandedRows({ 0: true });

            if (onBatchSuccess) onBatchSuccess();
        } catch (error) {
            console.error("Bulk creation error: ", error.response?.data || error.message);
            const data = error?.response?.data;
            const rowErr = data?.errors?.[0]?.error;
            const first = data && typeof data === "object" ? Object.values(data).flat()[0] : null;
            toast.error(rowErr || data?.message || (typeof first === "string" ? first : null) || "Failed to create loan products!");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-xl font-semibold text-[var(--accent)]">Batch Setup Loan Products</h2>
                    <p className="text-sm text-stone-500">Configure multiple loan schemes with custom limits, interest methods, and rules.</p>
                </div>
                <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                        setProducts([newRow()]);
                        setExpandedRows({ 0: true });
                    }}
                    className="text-xs h-8 text-stone-600"
                >
                    Clear All Rows
                </Button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-8">
                <div className="space-y-6">
                    {products.map((product, index) => (
                        <div
                            key={product._key || index}
                            className="p-6 border border-stone-200 rounded bg-white shadow-sm hover:shadow-sm transition-all relative group border-t-8 border-t-[var(--accent)]"
                        >
                            <div className="flex justify-between items-center mb-6 border-b border-stone-50 pb-4">
                                <span className="text-[11px] font-semibold px-3 py-1 bg-stone-100 rounded text-stone-500 uppercase tracking-widest border border-stone-200">
                                    Loan Scheme #{index + 1}
                                </span>
                                <div className="flex items-center gap-2">
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        onClick={() => toggleRow(index)}
                                        className="text-xs h-8 text-stone-600"
                                    >
                                        {expandedRows[index] ? "Collapse Details" : "Expand Details & Rules"}
                                    </Button>
                                    {products.length > 1 && (
                                        <Button
                                            type="button"
                                            onClick={() => removeProduct(index)}
                                            variant="ghost"
                                            className="text-rose-400 hover:text-rose-600 p-2 h-8 bg-rose-50"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </Button>
                                    )}
                                </div>
                            </div>

                            {/* Collapsed view summary */}
                            {!expandedRows[index] && (
                                <div className="text-xs text-stone-500 flex flex-wrap gap-4 items-center font-medium bg-stone-50 p-3 rounded">
                                    <div><strong className="text-stone-700">Name:</strong> {product.name || "Unnamed"}</div>
                                    <div><strong className="text-stone-700">Method:</strong> {product.interest_method}</div>
                                    <div><strong className="text-stone-700">Interest:</strong> {product.interest_rate}%</div>
                                    <div>
                                        <strong className="text-stone-700">Fee:</strong> {product.processing_fee_type === "Percentage" ? `${product.processing_fee}%` : `KES ${product.processing_fee_fixed_amount}`}
                                    </div>
                                    <div><strong className="text-stone-700">Onboarding Only:</strong> {product.is_onboarding_only ? "Yes" : "No"}</div>
                                </div>
                            )}

                            {/* Full expanded settings */}
                            {expandedRows[index] && (
                                <div className="space-y-6">
                                    <div className="grid grid-cols-1 md:grid-cols-12 gap-x-6 gap-y-4">
                                        {/* Basic Info */}
                                        <div className="md:col-span-4 space-y-1.5">
                                            <Label className="text-[10px] uppercase text-stone-500 tracking-wider">Product Name</Label>
                                            <Input
                                                placeholder="e.g. Normal Loan"
                                                value={product.name}
                                                onChange={(e) => handleInputChange(index, "name", e.target.value)}
                                                className="text-sm font-semibold"
                                            />
                                        </div>

                                        <div className="md:col-span-3 space-y-1.5">
                                            <Label className="text-[10px] uppercase text-stone-500 tracking-wider">Interest Method</Label>
                                            <select
                                                value={product.interest_method}
                                                onChange={(e) => handleInputChange(index, "interest_method", e.target.value)}
                                                className="w-full px-3 py-2 rounded-md border border-stone-300 bg-white text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[var(--primary)] focus:ring-2 focus:ring-[color-mix(in_srgb,var(--primary)_18%,transparent)] disabled:bg-stone-50 disabled:opacity-60"
                                            >
                                                <option value="Flat">Flat-rate</option>
                                                <option value="Reducing">Reducing Balance</option>
                                            </select>
                                        </div>

                                        <div className="md:col-span-2 space-y-1.5">
                                            <Label className="text-[10px] uppercase text-stone-500 tracking-wider">Interest (%)</Label>
                                            <Input
                                                type="number"
                                                value={product.interest_rate}
                                                onChange={(e) => handleInputChange(index, "interest_rate", e.target.value)}
                                                className="text-sm font-semibold text-emerald-600"
                                            />
                                        </div>

                                        <div className="md:col-span-3 space-y-1.5">
                                            <Label className="text-[10px] uppercase text-stone-500 tracking-wider">Processing Fee Type</Label>
                                            <select
                                                value={product.processing_fee_type}
                                                disabled={product.is_onboarding_only}
                                                onChange={(e) => {
                                                    handleInputChange(index, "processing_fee_type", e.target.value);
                                                    handleInputChange(index, "processing_fee", 0);
                                                    handleInputChange(index, "processing_fee_fixed_amount", 0);
                                                }}
                                                className="w-full px-3 py-2 rounded-md border border-stone-300 bg-white text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[var(--primary)] focus:ring-2 focus:ring-[color-mix(in_srgb,var(--primary)_18%,transparent)] disabled:bg-stone-50 disabled:opacity-60"
                                            >
                                                <option value="Percentage">Percentage of Principal (%)</option>
                                                <option value="Fixed">Fixed Amount (KES)</option>
                                            </select>
                                        </div>

                                        <div className="md:col-span-3 space-y-1.5">
                                            {product.processing_fee_type === "Percentage" ? (
                                                <>
                                                    <Label className="text-[10px] uppercase text-stone-500 tracking-wider">Processing Fee (%)</Label>
                                                    <Input
                                                        type="number"
                                                        value={product.processing_fee}
                                                        onChange={(e) => handleInputChange(index, "processing_fee", e.target.value)}
                                                        className="text-sm font-semibold text-amber-600"
                                                    />
                                                </>
                                            ) : (
                                                <>
                                                    <Label className="text-[10px] uppercase text-stone-500 tracking-wider">Processing Fee (KES)</Label>
                                                    <Input
                                                        type="number"
                                                        value={product.processing_fee_fixed_amount}
                                                        onChange={(e) => handleInputChange(index, "processing_fee_fixed_amount", e.target.value)}
                                                        className="text-sm font-semibold text-amber-600"
                                                    />
                                                </>
                                            )}
                                        </div>

                                        <div className="md:col-span-5 flex items-center gap-3 pt-6">
                                            <input
                                                type="checkbox"
                                                id={`is_onboarding_only_${index}`}
                                                checked={product.is_onboarding_only}
                                                onChange={(e) => {
                                                    const checked = e.target.checked;
                                                    handleInputChange(index, "is_onboarding_only", checked);
                                                    if (checked) {
                                                        handleInputChange(index, "processing_fee_type", "Fixed");
                                                        handleInputChange(index, "processing_fee", 0);
                                                    }
                                                }}
                                                className="h-4 w-4 accent-amber-600 rounded"
                                            />
                                            <div>
                                                <Label htmlFor={`is_onboarding_only_${index}`} className="text-xs text-amber-800 cursor-pointer">
                                                    Onboarding Only Product
                                                </Label>
                                                <p className="text-[10px] text-amber-600">Locked to Fixed processing fee type.</p>
                                            </div>
                                        </div>
                                    </div>

                                    {/* 2. GL Mappings */}
                                    <div className="border-t border-stone-100 pt-4">
                                        <h4 className="text-[10px] font-semibold text-stone-500 uppercase tracking-widest mb-3">Accounting Configuration (GL Links)</h4>
                                        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                                            <div className="space-y-1">
                                                <Label className="text-[10px] text-stone-600">Principal Asset GL</Label>
                                                <select
                                                    value={product.gl_principal_asset}
                                                    onChange={(e) => handleInputChange(index, "gl_principal_asset", e.target.value)}
                                                    className="w-full text-xs h-9 px-3 rounded-md border border-stone-300 bg-white text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[var(--primary)] focus:ring-2 focus:ring-[color-mix(in_srgb,var(--primary)_18%,transparent)] disabled:bg-stone-50 disabled:opacity-60"
                                                    disabled={isLoadingGL}
                                                >
                                                    <option value="">-- Select GL --</option>
                                                    <GLAccountOptions accounts={glAccounts} />
                                                </select>
                                            </div>

                                            <div className="space-y-1">
                                                <Label className="text-[10px] text-stone-600">Interest Revenue GL</Label>
                                                <select
                                                    value={product.gl_interest_revenue}
                                                    onChange={(e) => handleInputChange(index, "gl_interest_revenue", e.target.value)}
                                                    className="w-full text-xs h-9 px-3 rounded-md border border-stone-300 bg-white text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[var(--primary)] focus:ring-2 focus:ring-[color-mix(in_srgb,var(--primary)_18%,transparent)] disabled:bg-stone-50 disabled:opacity-60"
                                                    disabled={isLoadingGL}
                                                >
                                                    <option value="">-- Select GL --</option>
                                                    <GLAccountOptions accounts={glAccounts} />
                                                </select>
                                            </div>

                                            <div className="space-y-1">
                                                <Label className="text-[10px] text-stone-600">Penalty Revenue GL</Label>
                                                <select
                                                    value={product.gl_penalty_revenue}
                                                    onChange={(e) => handleInputChange(index, "gl_penalty_revenue", e.target.value)}
                                                    className="w-full text-xs h-9 px-3 rounded-md border border-stone-300 bg-white text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[var(--primary)] focus:ring-2 focus:ring-[color-mix(in_srgb,var(--primary)_18%,transparent)] disabled:bg-stone-50 disabled:opacity-60"
                                                    disabled={isLoadingGL}
                                                >
                                                    <option value="">-- Select GL --</option>
                                                    <GLAccountOptions accounts={glAccounts} />
                                                </select>
                                            </div>

                                            <div className="space-y-1">
                                                <Label className="text-[10px] text-stone-600">Processing Fee GL</Label>
                                                <select
                                                    value={product.gl_processing_fee_revenue}
                                                    onChange={(e) => handleInputChange(index, "gl_processing_fee_revenue", e.target.value)}
                                                    className="w-full text-xs h-9 px-3 rounded-md border border-stone-300 bg-white text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[var(--primary)] focus:ring-2 focus:ring-[color-mix(in_srgb,var(--primary)_18%,transparent)] disabled:bg-stone-50 disabled:opacity-60"
                                                    disabled={isLoadingGL}
                                                >
                                                    <option value="">-- Select GL --</option>
                                                    <GLAccountOptions accounts={glAccounts} />
                                                </select>
                                            </div>
                                        </div>
                                    </div>

                                    {/* 3. Product Rules & Limits */}
                                    <div className="border-t border-stone-100 pt-4">
                                        <h4 className="text-[10px] font-semibold text-stone-500 uppercase tracking-widest mb-3">Product Rules & Limits (Optional)</h4>
                                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                            {/* Principal Limits */}
                                            <div className="bg-stone-50/50 p-3 border rounded space-y-2">
                                                <h5 className="text-[10px] font-semibold text-stone-700">Principal Limit (KES)</h5>
                                                <div className="grid grid-cols-2 gap-2">
                                                    <div>
                                                        <Label className="text-[9px] text-stone-500">Min Principal</Label>
                                                        <Input
                                                            type="number"
                                                            value={product.min_principal_amount}
                                                            onChange={(e) => handleInputChange(index, "min_principal_amount", e.target.value)}
                                                            className="h-8 text-xs"
                                                            placeholder="Min"
                                                        />
                                                    </div>
                                                    <div>
                                                        <Label className="text-[9px] text-stone-500">Max Principal</Label>
                                                        <Input
                                                            type="number"
                                                            value={product.max_principal_amount}
                                                            onChange={(e) => handleInputChange(index, "max_principal_amount", e.target.value)}
                                                            className="h-8 text-xs"
                                                            placeholder="Max"
                                                        />
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Term Limits */}
                                            <div className="bg-stone-50/50 p-3 border rounded space-y-2">
                                                <h5 className="text-[10px] font-semibold text-stone-700">Term Limit (Months)</h5>
                                                <div className="grid grid-cols-2 gap-2">
                                                    <div>
                                                        <Label className="text-[9px] text-stone-500">Min Months</Label>
                                                        <Input
                                                            type="number"
                                                            value={product.min_term_months}
                                                            onChange={(e) => handleInputChange(index, "min_term_months", e.target.value)}
                                                            className="h-8 text-xs"
                                                            placeholder="Min"
                                                        />
                                                    </div>
                                                    <div>
                                                        <Label className="text-[9px] text-stone-500">Max Months</Label>
                                                        <Input
                                                            type="number"
                                                            value={product.max_term_months}
                                                            onChange={(e) => handleInputChange(index, "max_term_months", e.target.value)}
                                                            className="h-8 text-xs"
                                                            placeholder="Max"
                                                        />
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Rules checkboxes */}
                                            <div className="space-y-2">
                                                {/* Multiplier Rule */}
                                                <div className="p-2 bg-stone-50/50 border rounded space-y-1.5">
                                                    <div className="flex items-center gap-2">
                                                        <input
                                                            type="checkbox"
                                                            id={`rule_savings_multiplier_enabled_${index}`}
                                                            checked={product.rule_savings_multiplier_enabled}
                                                            onChange={(e) => handleInputChange(index, "rule_savings_multiplier_enabled", e.target.checked)}
                                                            className="h-3.5 w-3.5"
                                                        />
                                                        <Label htmlFor={`rule_savings_multiplier_enabled_${index}`} className="text-[10px] cursor-pointer">
                                                            Savings Multiplier
                                                        </Label>
                                                    </div>
                                                    {product.rule_savings_multiplier_enabled && (
                                                        <div className="flex items-center gap-2 pl-5">
                                                            <span className="text-[9px] text-stone-500">Max:</span>
                                                            <Input
                                                                type="number"
                                                                step="0.1"
                                                                value={product.max_savings_multiplier}
                                                                onChange={(e) => handleInputChange(index, "max_savings_multiplier", e.target.value)}
                                                                className="h-7 text-xs w-20"
                                                            />
                                                        </div>
                                                    )}
                                                </div>

                                                {/* First Time Rule */}
                                                <div className="p-2 bg-stone-50/50 border rounded space-y-1.5">
                                                    <div className="flex items-center gap-2">
                                                        <input
                                                            type="checkbox"
                                                            id={`rule_first_time_applicant_enabled_${index}`}
                                                            checked={product.rule_first_time_applicant_enabled}
                                                            onChange={(e) => handleInputChange(index, "rule_first_time_applicant_enabled", e.target.checked)}
                                                            className="h-3.5 w-3.5"
                                                        />
                                                        <Label htmlFor={`rule_first_time_applicant_enabled_${index}`} className="text-[10px] cursor-pointer">
                                                            First-Time Applicant
                                                        </Label>
                                                    </div>
                                                    {product.rule_first_time_applicant_enabled && (
                                                        <div className="grid grid-cols-2 gap-2 pl-5">
                                                            <div>
                                                                <span className="text-[8px] text-stone-500">Max Savings %</span>
                                                                <Input
                                                                    type="number"
                                                                    value={product.first_time_max_savings_percent}
                                                                    onChange={(e) => handleInputChange(index, "first_time_max_savings_percent", e.target.value)}
                                                                    className="h-7 text-xs"
                                                                />
                                                            </div>
                                                            <div>
                                                                <span className="text-[8px] text-stone-500">Max Principal</span>
                                                                <Input
                                                                    type="number"
                                                                    value={product.first_time_max_principal}
                                                                    onChange={(e) => handleInputChange(index, "first_time_max_principal", e.target.value)}
                                                                    className="h-7 text-xs"
                                                                />
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Same pricing, repayment, insurance and rounding settings as the single form */}
                                    <RowExtras
                                        product={product}
                                        glAccounts={glAccounts}
                                        isLoadingGL={isLoadingGL}
                                        onChange={(vals) => replaceProduct(index, vals)}
                                    />
                                </div>
                            )}
                        </div>
                    ))}

                    {products.length < 15 && (
                        <Button
                            type="button"
                            variant="outline"
                            onClick={addProduct}
                            className="w-full border-dashed border-2 text-stone-400 hover:text-[var(--accent)] hover:border-[var(--accent)] flex items-center justify-center gap-2 text-sm rounded-[1.5rem]"
                        >
                            <Plus className="w-5 h-5" /> Add Another Loan Scheme
                        </Button>
                    )}
                </div>

                <div className="flex justify-end pt-4">
                    <Button variant="outline"
                        type="submit"
                        className="hover:bg-stone-800 flex items-center gap-2 shadow-stone-200"
                        disabled={loading || isLoadingGL}
                    >
                        {loading ? "Registering Batch..." : <><Save className="w-5 h-5 mr-1" /> Commit Schemes</>}
                    </Button>
                </div>
            </form>
        </div>
    );
}

export default BulkLoanProductCreate;

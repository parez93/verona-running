"use client";

import {Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis} from "recharts";

const axisTick = {fill: "var(--on-surface-variant)", fontSize: 12};
const tooltipProps = {
    cursor: {fill: "var(--surface-container)", stroke: "var(--outline-variant)"},
    contentStyle: {
        background: "var(--surface-container-lowest)",
        border: "1px solid var(--outline-variant)",
        borderRadius: 8,
        color: "var(--on-surface)",
        fontSize: 13,
    },
    labelStyle: {color: "var(--on-surface-variant)"},
    itemStyle: {color: "var(--on-surface)"},
};

export type ChartPoint = { label: string; value: number; highlight?: boolean };

export function KmBarChart({data, unit}: { data: ChartPoint[]; unit: string }) {
    return (
        <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{top: 20, right: 4, left: -20, bottom: 0}}>
                <CartesianGrid vertical={false} stroke="var(--outline-variant)" strokeDasharray="3 3"/>
                <XAxis dataKey="label" tickLine={false} axisLine={false} tick={axisTick}/>
                <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={axisTick} width={44}/>
                <Tooltip {...tooltipProps} formatter={v => [`${v} ${unit}`, ""]} separator=""/>
                <Bar
                    dataKey="value"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={48}
                    label={{position: "top", fill: "var(--on-surface-variant)", fontSize: 12, fontFamily: "var(--font-mono)"}}
                >
                    {data.map((d, i) => (
                        <Cell key={i} fill={d.highlight ? "var(--primary)" : "color-mix(in oklab, var(--primary) 55%, transparent)"}/>
                    ))}
                </Bar>
            </BarChart>
        </ResponsiveContainer>
    );
}

export function XpAreaChart({data, unit}: { data: ChartPoint[]; unit: string }) {
    return (
        <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{top: 20, right: 8, left: -20, bottom: 0}}>
                <defs>
                    <linearGradient id="vr-xp-fill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="var(--brand-violet)" stopOpacity={0.35}/>
                        <stop offset="100%" stopColor="var(--brand-violet)" stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="vr-xp-stroke" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stopColor="var(--brand-coral)"/>
                        <stop offset="55%" stopColor="var(--brand-violet)"/>
                        <stop offset="100%" stopColor="var(--primary)"/>
                    </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke="var(--outline-variant)" strokeDasharray="3 3"/>
                <XAxis dataKey="label" tickLine={false} axisLine={false} tick={axisTick}/>
                <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={axisTick} width={44}/>
                <Tooltip {...tooltipProps} formatter={v => [`${v} ${unit}`, ""]} separator=""/>
                <Area
                    type="monotone"
                    dataKey="value"
                    stroke="url(#vr-xp-stroke)"
                    strokeWidth={3}
                    fill="url(#vr-xp-fill)"
                    dot={{r: 3, fill: "var(--brand-violet)", strokeWidth: 0}}
                    activeDot={{r: 5}}
                />
            </AreaChart>
        </ResponsiveContainer>
    );
}

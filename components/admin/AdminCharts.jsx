"use client";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  CartesianGrid,
} from "recharts";

export function AdminCharts({ predictionsBySport = [], predictionOutcomes = [] }) {
  const nonZeroOutcomes = predictionOutcomes.filter((d) => d.value > 0);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      <div className="rp-card p-5 space-y-3">
        <div>
          <h3 className="text-sm font-bold text-white">
            Predictions by Sport
          </h3>
          <p className="text-xs text-rp-muted">
            Prediction volume and INR staked per sport category
          </p>
        </div>
        <div className="h-64 w-full">
          {predictionsBySport.length === 0 ? (
            <div className="h-full flex items-center justify-center text-xs text-rp-muted">
              No prediction data recorded yet.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={predictionsBySport}>
                <CartesianGrid strokeDasharray="3 3" stroke="#2D3849" />
                <XAxis dataKey="sport" stroke="#9AA5B5" fontSize={11} />
                <YAxis stroke="#9AA5B5" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#191F29",
                    borderColor: "#2D3849",
                    borderRadius: 12,
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="predictions" name="Predictions" fill="#18B978" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      <div className="rp-card p-5 space-y-3">
        <div>
          <h3 className="text-sm font-bold text-white">
            Prediction Outcomes Breakdown
          </h3>
          <p className="text-xs text-rp-muted">
            Distribution of Pending, Won, Lost, and Voided predictions
          </p>
        </div>
        <div className="h-64 w-full flex flex-col sm:flex-row items-center justify-center gap-4">
          {nonZeroOutcomes.length === 0 ? (
            <div className="text-xs text-rp-muted">
              No prediction outcomes recorded yet.
            </div>
          ) : (
            <>
              <div className="w-full sm:w-1/2 h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={nonZeroOutcomes}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={45}
                      outerRadius={78}
                      paddingAngle={3}
                    >
                      {nonZeroOutcomes.map((entry) => (
                        <Cell key={entry.name} fill={entry.fill} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#191F29",
                        borderColor: "#2D3849",
                        borderRadius: 12,
                        fontSize: 12,
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-2 text-xs min-w-[140px]">
                {predictionOutcomes.map((item) => (
                  <div
                    key={item.name}
                    className="flex items-center justify-between gap-4"
                  >
                    <span className="flex items-center gap-2 text-rp-muted">
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: item.fill }}
                      />
                      {item.name}
                    </span>
                    <span className="font-bold text-white">{item.value}</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

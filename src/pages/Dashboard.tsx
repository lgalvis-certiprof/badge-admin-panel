import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Award, Users, TrendingUp, CheckCircle } from "lucide-react";

export default function Dashboard() {
  const stats = [
    {
      name: "Total Badges",
      value: "24",
      icon: Award,
      change: "+4.75%",
      changeType: "positive",
    },
    {
      name: "Active Users",
      value: "1,234",
      icon: Users,
      change: "+12.5%",
      changeType: "positive",
    },
    {
      name: "Badges Earned",
      value: "5,678",
      icon: CheckCircle,
      change: "+18.2%",
      changeType: "positive",
    },
    {
      name: "Completion Rate",
      value: "67%",
      icon: TrendingUp,
      change: "+2.4%",
      changeType: "positive",
    },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-foreground">Dashboard</h1>
        <p className="text-muted-foreground mt-2">
          Welcome back! Here's an overview of your badges system.
        </p>
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.name} className="border-border bg-card">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {stat.name}
                </CardTitle>
                <Icon className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-foreground">{stat.value}</div>
                <p className="text-xs text-success mt-1">
                  {stat.change} from last month
                </p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="border-border bg-card">
          <CardHeader>
            <CardTitle className="text-foreground">Recent Activity</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="flex items-center gap-4 border-b border-border pb-4 last:border-0">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                    <Award className="h-5 w-5 text-primary" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-foreground">
                      New badge "Expert Contributor" earned
                    </p>
                    <p className="text-xs text-muted-foreground">2 hours ago</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="border-border bg-card">
          <CardHeader>
            <CardTitle className="text-foreground">Popular Badges</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {[
                { name: "First Contribution", earned: 234 },
                { name: "Team Player", earned: 189 },
                { name: "Bug Hunter", earned: 156 },
              ].map((badge) => (
                <div key={badge.name} className="flex items-center justify-between border-b border-border pb-4 last:border-0">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-accent/10">
                      <Award className="h-5 w-5 text-accent" />
                    </div>
                    <span className="text-sm font-medium text-foreground">{badge.name}</span>
                  </div>
                  <span className="text-sm text-muted-foreground">{badge.earned} earned</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Plus, Search, Award } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const mockBadges = [
  {
    id: 1,
    name: "First Contribution",
    description: "Made your first contribution to the project",
    category: "Achievement",
    earned: 234,
    status: "active",
  },
  {
    id: 2,
    name: "Team Player",
    description: "Collaborated with 5 or more team members",
    category: "Collaboration",
    earned: 189,
    status: "active",
  },
  {
    id: 3,
    name: "Bug Hunter",
    description: "Found and reported 10 critical bugs",
    category: "Quality",
    earned: 156,
    status: "active",
  },
  {
    id: 4,
    name: "Expert Contributor",
    description: "Made 100+ contributions",
    category: "Achievement",
    earned: 89,
    status: "active",
  },
  {
    id: 5,
    name: "Code Reviewer",
    description: "Reviewed 50+ pull requests",
    category: "Collaboration",
    earned: 67,
    status: "active",
  },
  {
    id: 6,
    name: "Documentation Master",
    description: "Improved documentation significantly",
    category: "Quality",
    earned: 45,
    status: "active",
  },
];

export default function Badges() {
  const [searchQuery, setSearchQuery] = useState("");
  const [open, setOpen] = useState(false);

  const filteredBadges = mockBadges.filter((badge) =>
    badge.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Badges</h1>
          <p className="text-muted-foreground mt-2">Manage and create badges for your users</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="bg-primary text-primary-foreground hover:bg-primary/90">
              <Plus className="mr-2 h-4 w-4" />
              Create Badge
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>Create New Badge</DialogTitle>
              <DialogDescription>
                Add a new badge to your system. Fill in the details below.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="name">Badge Name</Label>
                <Input id="name" placeholder="e.g., Master Contributor" />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  placeholder="Describe what this badge represents..."
                  rows={3}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="category">Category</Label>
                <Input id="category" placeholder="e.g., Achievement" />
              </div>
            </div>
            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button className="bg-primary text-primary-foreground" onClick={() => setOpen(false)}>
                Create Badge
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex items-center gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search badges..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {filteredBadges.map((badge) => (
          <Card key={badge.id} className="border-border bg-card hover:shadow-md transition-shadow">
            <CardContent className="p-6">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
                    <Award className="h-6 w-6 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-foreground">{badge.name}</h3>
                    <Badge variant="secondary" className="mt-1">
                      {badge.category}
                    </Badge>
                  </div>
                </div>
              </div>
              <p className="mt-4 text-sm text-muted-foreground">{badge.description}</p>
              <div className="mt-4 flex items-center justify-between border-t border-border pt-4">
                <span className="text-xs text-muted-foreground">Earned by</span>
                <span className="text-sm font-semibold text-foreground">{badge.earned} users</span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

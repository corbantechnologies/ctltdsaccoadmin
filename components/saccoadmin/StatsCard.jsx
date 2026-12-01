"use client";

import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";

const StatsCard = ({ title, value, Icon, description }) => {
  return (
    <>
      <Card className="shadow-sm hover:shadow-sm transition-all duration-200">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">
            {title}
          </CardTitle>
          <Icon className="h-4 w-4 text-primary" />
        </CardHeader>
        <CardContent>
          <div className="text-lg sm:text-xl xl:text-2xl font-semibold text-foreground break-words">{value}</div>
          {description && (
            <p className="text-xs text-muted-foreground mt-1">{description}</p>
          )}
        </CardContent>
      </Card>
    </>
  );
};

export default StatsCard;

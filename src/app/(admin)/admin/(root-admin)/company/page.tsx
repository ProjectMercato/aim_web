"use client";

import { useState } from "react";
import { Download, LayoutGrid, List } from "lucide-react";
import { SearchFilters } from "@/components/company/SearchFilters";
import { CompanyCard } from "@/components/company/CompanyCard";
import { CompanyTable } from "@/components/company/CompanyTable";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  fetchAllCompanies,
  useFetchCompanies,
} from "@/api/company/api.company";
import {
  ICompanyFilterDto,
  ICompanyList,
} from "@/components/interface/company/company.interface";
import { useRouter } from "next/navigation";
import { ErrorView, LoadingView } from "@/components/common/StateView";

type ViewMode = "table" | "cards";

const Companies = () => {
  const router = useRouter();

  const [viewMode, setViewMode] = useState<ViewMode>("table");
  const [isExporting, setIsExporting] = useState(false);
  const [exportError, setExportError] = useState("");
  const [filters, setFilters] = useState<ICompanyFilterDto>({
    page: 1,
    limit: 20,
    name: "",
    ownerPhone: "",
  });

  const {
    data,
    isLoading,
    error,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    refetch,
  } = useFetchCompanies(filters.limit, filters.name, filters.ownerPhone);

  const companies =
    data?.pages.flatMap((page) => page.data) || ([] as ICompanyList[]);

  if (isLoading) {
    return <LoadingView />;
  }

  if (error) {
    return <ErrorView refetch={refetch} />;
  }

  const handleSearch = (name: string, phone: string) => {
    setFilters((prev) => ({
      ...prev,
      name: name || undefined,
      ownerPhone: phone || undefined,
    }));
    // Refetch is handled automatically by queryKey changes in the hook
  };

  const handelCompanyClick = (id: string) => {
    router.push(`/admin/company/${id}`);
    // router.push(router.pathname + "/" + id);
  };

  const handleExportCompanies = async () => {
    setIsExporting(true);
    setExportError("");

    try {
      const allCompanies = await fetchAllCompanies();
      const rows = [
        [
          "Company ID",
          "Company Name",
          "Owner",
          "Owner Phone",
          "Plan",
          "Subscription Status",
          "Trend (%)",
          "Created At",
        ],
        ...allCompanies.map((company) => [
          company.id,
          company.name,
          company.owner?.name ?? "",
          company.owner?.phoneNumber ?? "",
          company.subscription?.plan.name ?? "",
          company.subscription?.status ?? "",
          company.trend,
          company.createdAt,
        ]),
      ];
      const csv = `\uFEFF${rows
        .map((row) =>
          row
            .map((value) => {
              const text = String(value ?? "");
              const safeText =
                typeof value === "string" &&
                /^[\t\r\n ]*[=+\-@]/.test(text)
                  ? `'${text}`
                  : text;
              return `"${safeText.replace(/"/g, '""')}"`;
            })
            .join(","),
        )
        .join("\r\n")}`;
      const url = URL.createObjectURL(
        new Blob([csv], { type: "text/csv;charset=utf-8" }),
      );
      const link = document.createElement("a");
      link.href = url;
      link.download = `companies-${new Date().toISOString().slice(0, 10)}.csv`;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      console.error("Failed to export companies", error);
      setExportError("Could not export companies. Please try again.");
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Companies</h1>
          <p className="text-muted-foreground">
            Manage and view all registered companies
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-md border p-1">
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportCompanies}
            disabled={isExporting}
          >
            <Download className="mr-2 h-4 w-4" />
            {isExporting ? "Exporting..." : "Export CSV"}
          </Button>
          <Button
            variant={viewMode === "table" ? "secondary" : "ghost"}
            size="sm"
            onClick={() => setViewMode("table")}
          >
            <List className="h-4 w-4" />
          </Button>
          <Button
            variant={viewMode === "cards" ? "secondary" : "ghost"}
            size="sm"
            onClick={() => setViewMode("cards")}
          >
            <LayoutGrid className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {exportError && (
        <p role="alert" className="text-sm text-destructive">
          {exportError}
        </p>
      )}

      <Card>
        {/* <CardHeader>
          <CardTitle className="text-lg">Search Filters</CardTitle>
        </CardHeader> */}
        <CardContent>
          <SearchFilters onSearch={handleSearch} />
        </CardContent>
      </Card>

      {viewMode === "table" ? (
        <CompanyTable companies={companies} onSelect={handelCompanyClick} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {companies?.map((company) => (
            <CompanyCard
              key={company.id}
              company={company}
              onSelect={handelCompanyClick}
            />
          ))}
        </div>
      )}

      {hasNextPage && (
        <div className="flex justify-center pt-4">
          <Button
            variant="outline"
            size="lg"
            onClick={() => fetchNextPage()}
            disabled={isFetchingNextPage}
            className="min-w-[200px]"
          >
            {isFetchingNextPage ? (
              <div className="flex items-center gap-2">
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                Loading...
              </div>
            ) : (
              "Load More Companies"
            )}
          </Button>
        </div>
      )}

      {!hasNextPage && companies.length > 0 && (
        <p className="text-center text-sm text-muted-foreground pt-4">
          No more companies to show
        </p>
      )}
    </div>
  );
};

export default Companies;

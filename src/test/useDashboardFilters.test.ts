import { describe, expect, it } from "vitest";
import {
  DEFAULT_FILTERS,
  parseFiltersFromSearch,
  serializeFiltersToParams,
} from "@/hooks/useDashboardFilters";

describe("URL filter parser & serializer", () => {
  it("retorna filtros padrão quando a query string está vazia", () => {
    expect(parseFiltersFromSearch("")).toEqual(DEFAULT_FILTERS);
  });

  it("unifica parâmetro legado month com months quando months não está presente", () => {
    const parsed = parseFiltersFromSearch("?month=04&period=quarter");
    expect(parsed.months).toEqual(["04"]);
    expect(parsed.period).toBe("quarter");
  });

  it("prioriza months CSV sobre month legado e ignora period inválido", () => {
    const parsed = parseFiltersFromSearch("?month=01&months=NOV,DEZ&period=invalido");
    expect(parsed.months).toEqual(["NOV", "DEZ"]);
    expect(parsed.period).toBe("mensal");
  });

  it("reconhece preset SAG válido e ignora preset desconhecido", () => {
    expect(parseFiltersFromSearch("?preset=SP_HOME").preset).toBe("SP_HOME");
    expect(parseFiltersFromSearch("?preset=INVALIDO").preset).toBeUndefined();
  });

  it("trunca busca textual em 80 caracteres e lê flag de higiene clean=1", () => {
    const longQ = "a".repeat(120);
    const parsed = parseFiltersFromSearch(`?q=${longQ}&clean=1&sag=HVC,PV`);
    expect(parsed.q).toHaveLength(80);
    expect(parsed.hideInvalidData).toBe(true);
    expect(parsed.sag).toEqual(["HVC", "PV"]);
  });

  it("serializa apenas diferenças em relação ao padrão e ordena CSVs", () => {
    const params = serializeFiltersToParams({
      ...DEFAULT_FILTERS,
      sag: ["PV", "HVC", "HVC"],
      hideInvalidData: true,
      preset: "SP_VOZ",
    });

    expect(params.get("months")).toBeNull();
    expect(params.get("period")).toBeNull();
    expect(params.get("sag")).toBe("HVC,PV");
    expect(params.get("clean")).toBe("1");
    expect(params.get("preset")).toBe("SP_VOZ");
  });
});

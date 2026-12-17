export type CityOption = {
  name: string;
  province?: string;
};

export function getCityOptions<T extends CityOption>(
  cities: readonly T[],
  searchTerm = "",
): T[] {
  const normalizedSearch = searchTerm.trim().toLocaleLowerCase();

  return cities
    .filter((city) => {
      if (!normalizedSearch) {
        return true;
      }
      return `${city.name} ${city.province ?? ""}`
        .toLocaleLowerCase()
        .includes(normalizedSearch);
    })
    .sort((left, right) => {
      const leftIsSindh = left.province?.toLocaleLowerCase() === "sindh";
      const rightIsSindh = right.province?.toLocaleLowerCase() === "sindh";

      if (leftIsSindh !== rightIsSindh) {
        return leftIsSindh ? -1 : 1;
      }

      if (!leftIsSindh) {
        const provinceOrder = (left.province ?? "").localeCompare(
          right.province ?? "",
        );
        if (provinceOrder !== 0) {
          return provinceOrder;
        }
      }

      return left.name.localeCompare(right.name);
    });
}

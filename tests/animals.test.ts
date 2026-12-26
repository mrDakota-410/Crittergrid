import { describe, expect, it } from "vitest";
import { ANIMALS, animalBalloonSvg, animalById, animalSvg } from "../src/animals";

describe("animals", () => {
  it("uses a rooster instead of a rabbit", () => {
    expect(animalById(7)?.name).toBe("Rooster");
    expect(ANIMALS.map((animal) => animal.name)).not.toContain("Rabbit");
    expect(animalSvg(7)).toContain('aria-label="Rooster"');
    expect(animalBalloonSvg(7)).toContain('aria-label="Rooster balloon"');
    expect(animalSvg(7)).not.toContain("Rabbit");
    expect(animalBalloonSvg(7)).not.toContain("Rabbit");
  });

  it("draws the cat with slanted almond eyes and dark slit pupils", () => {
    const cat = animalSvg(1);
    expect(cat).toContain('aria-label="Cat"');
    expect(cat).toContain("rotate(-38 23.6 33.4)");
    expect(cat).toContain("rotate(38 40.4 33.4)");
    expect(cat).toContain('rx="1.45" ry="3.7" fill="#101010"');
    expect(cat).toContain('stroke="#141414"');
    expect(cat).toContain("3.1 36.4");
    expect(cat).toContain("60.9 36.4");
    expect(cat).not.toContain('M18 40 H7');
  });
});

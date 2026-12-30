import { Card, HelperText, Switch } from "@ff6wc/ui";
import { useEffect, useState } from "react";
import { useDispatch } from "react-redux";
import { InputLabel } from "~/components/InputLabel/InputLabel";
import { setFlag, useFlagValueSelector } from "~/state/flagSlice";
import { FlagSubflagSelect } from "~/components/FlagSubflagSelect/FlagSubflagSelect";
import { FlagSelect } from "~/components/FlagSelect/FlagSelect";
import { FlagSwitch } from "~/components/FlagSwitch/FlagSwitch";
import { Divider } from "@ff6wc/ui/Divider/Divider";

const battleOptions = [
  {
    defaultValue: true,
    flag: "-bbs",
    helperText: "Boss battles are shuffled (No repeats)",
    label: "Shuffled",
    isStatic: true,
  },
  {
    defaultValue: true,
    flag: "-bbr",
    helperText: "Boss battles are randomized (Possible repeats)",
    label: "Random",
    isStatic: true,
  },
];

const SHUFFLE_DRAGONS = {
  defaultValue: "shuffle",
  flag: "-drloc",
  helperText: "Dragons battles are shuffled amongst themselves",
  label: "Shuffled",
  isStatic: true,
};
const dragonOptions = [
  {
    defaultValue: "original",
    flag: "-drloc",
    helperText: "Dragons battles are unchanged",
    label: "Original",
    isStatic: true,
  },
  SHUFFLE_DRAGONS,
  {
    defaultValue: "mix",
    flag: "-drloc",
    helperText:
      "Dragons are added to the general boss pool. If boss battles are original, they will shuffle amongst themselves",
    label: "Mixed",
    isStatic: true,
  },
];

const MIX_STATUES = {
  defaultValue: "mix",
  flag: "-stloc",
  helperText:
    "Doom, Goddess, and Poltrgeist are mixed into the general boss pool. If boss battles are original, they will shuffle amongst themselves",
  label: "Mixed",
  isStatic: true,
};
const statueOptions = [
  {
    defaultValue: "original",
    flag: "-stloc",
    helperText:
      "Doom, Goddess, and Poltrgeist are fought in their original locations",
    label: "Original",
    isStatic: true,
  },
  {
    defaultValue: "shuffle",
    flag: "-stloc",
    helperText: "Doom, Goddess, and Poltrgeist are shuffled amongst themselves",
    label: "Shuffled",
    isStatic: true,
  },
  MIX_STATUES,
];

const oopsOptions = [
  { value: "random", label: "Random" },
  { value: "Air Force", label: "Air Force" },
  { value: "Atma", label: "Atma" },
  { value: "AtmaWeapon", label: "AtmaWeapon" },
  { value: "BL Tentacle", label: "BL Tentacle" },
  { value: "BR Tentacle", label: "BR Tentacle" },
  { value: "Blue Drgn", label: "Blue Drgn" },
  { value: "Chadarnook (Demon)", label: "Chadarnook (Demon)" },
  { value: "Chadarnook (Painting)", label: "Chadarnook (Painting)" },
  { value: "Chupon", label: "Chupon" },
  { value: "Curley", label: "Curley" },
  { value: "Dadaluma", label: "Dadaluma" },
  { value: "Dirt Drgn", label: "Dirt Drgn" },
  { value: "Doom", label: "Doom" },
  { value: "Doom Gaze", label: "Doom Gaze" },
  { value: "Dullahan", label: "Dullahan" },
  { value: "FlameEater", label: "FlameEater" },
  { value: "GhostTrain", label: "GhostTrain" },
  { value: "Goddess", label: "Goddess" },
  { value: "Gold Drgn", label: "Gold Drgn" },
  { value: "Guardian", label: "Guardian" },
  { value: "Head", label: "Head" },
  { value: "Hidon", label: "Hidon" },
  { value: "Hidonite1", label: "Hidonite1" },
  { value: "Hidonite2", label: "Hidonite2" },
  { value: "Hidonite3", label: "Hidonite3" },
  { value: "Hidonite4", label: "Hidonite4" },
  { value: "Ice Dragon", label: "Ice Dragon" },
  { value: "Ifrit", label: "Ifrit" },
  { value: "Inferno", label: "Inferno" },
  { value: "Ipooh", label: "Ipooh" },
  { value: "KatanaSoul", label: "KatanaSoul" },
  { value: "Kefka (Final)", label: "Kefka (Final)" },
  { value: "Kefka (Narshe)", label: "Kefka (Narshe)" },
  { value: "Larry", label: "Larry" },
  { value: "Laser Gun", label: "Laser Gun" },
  { value: "Leader", label: "Leader" },
  { value: "Left Blade", label: "Left Blade" },
  { value: "Left Crane", label: "Left Crane" },
  { value: "MagiMaster", label: "MagiMaster" },
  { value: "Marshal", label: "Marshal" },
  { value: "MissileBay", label: "MissileBay" },
  { value: "Moe", label: "Moe" },
  { value: "Naughty", label: "Naughty" },
  { value: "Nerapa", label: "Nerapa" },
  { value: "Number 024", label: "Number 024" },
  { value: "Number 128", label: "Number 128" },
  { value: "Phunbaba 3", label: "Phunbaba 3" },
  { value: "Phunbaba 4", label: "Phunbaba 4" },
  { value: "Piranha", label: "Piranha" },
  { value: "Poltrgeist", label: "Poltrgeist" },
  { value: "Presenter", label: "Presenter" },
  { value: "Red Dragon", label: "Red Dragon" },
  { value: "Right Blade", label: "Right Blade" },
  { value: "Right Crane", label: "Right Crane" },
  { value: "Rizopas", label: "Rizopas" },
  { value: "Rough", label: "Rough" },
  { value: "Shiva", label: "Shiva" },
  { value: "Skull Drgn", label: "Skull Drgn" },
  { value: "SoulSaver", label: "SoulSaver" },
  { value: "Speck", label: "Speck" },
  { value: "SrBehemoth", label: "SrBehemoth" },
  { value: "Storm Drgn", label: "Storm Drgn" },
  { value: "Striker", label: "Striker" },
  { value: "TL Tentacle", label: "TL Tentacle" },
  { value: "TR Tentacle", label: "TR Tentacle" },
  { value: "Tritoch", label: "Tritoch" },
  { value: "TunnelArmr", label: "TunnelArmr" },
  { value: "Ultros 1", label: "Ultros 1" },
  { value: "Ultros 2", label: "Ultros 2" },
  { value: "Ultros 3", label: "Ultros 3" },
  { value: "Ultros 4", label: "Ultros 4" },
  { value: "Umaro", label: "Umaro" },
  { value: "Vargas", label: "Vargas" },
  { value: "Whelk", label: "Whelk" },
  { value: "White Drgn", label: "White Drgn" },
  { value: "Wrexsoul", label: "Wrexsoul" },
  // the backend splits the flagstring on whitespace, so "-oops Air Force"
  // would fail; the generator matches names on letters and digits only
].map((option) => ({
  ...option,
  value: option.value.replace(/[^A-Za-z0-9]/g, ""),
}));

// -fb: the final boss, on tier 4 of the final battle. Kefka when the flag is
// absent. "random" draws from the roster and "randomx" from the roster and
// the extended bosses together: the list's "Random" is the one or the other
// by the switch, and the bosses listed under it are those it draws from
const FINAL_BOSS_README =
  "https://github.com/HansGR/WorldsCollide/blob/final-boss/final_boss/README.md";
const RANDOM_FINAL_BOSS = "random";
const RANDOM_EXTENDED_FINAL_BOSS = "randomx";
const finalBossOptions = [
  { value: "ultimaro", label: "Ultimaro" },
  { value: "uncleulty", label: "Uncle Ulty" },
  { value: "grampaluma", label: "Grampaluma" },
  { value: "kingpug", label: "King Pug" },
  { value: "czardragon", label: "CzarDragon" },
  { value: "juggernaut", label: "Juggernaut" },
  { value: "negarapa", label: "Negarapa" },
  { value: "atmorpheus", label: "Atmorpheus" },
];
const extendedFinalBossOptions = [
  { value: "darkunicorn", label: "Dk Unicorn" },
  { value: "stareater", label: "Star Eater" },
  { value: "reactorex", label: "Reactor EX" },
  { value: "kijin", label: "Kijin" },
  { value: "number060", label: "Number 060" },
  { value: "ctrlaltdel", label: "CTRL/ALT/DEL" },
  { value: "ziegfried", label: "Ziegfried" },
];
const isExtendedFinalBoss = (value: unknown) =>
  extendedFinalBossOptions.some((option) => option.value === value);

const FinalBoss = () => {
  const dispatch = useDispatch();
  const finalBoss = useFlagValueSelector<string | null>("-fb");
  const [showExtended, setShowExtended] = useState(false);

  // a flagstring or preset can name an extended boss, or the random one of
  // all of them: the switch follows; and the roster's random one turns it off
  useEffect(() => {
    if (
      isExtendedFinalBoss(finalBoss) ||
      finalBoss === RANDOM_EXTENDED_FINAL_BOSS
    ) {
      setShowExtended(true);
    } else if (finalBoss === RANDOM_FINAL_BOSS) {
      setShowExtended(false);
    }
  }, [finalBoss]);

  const onShowExtended = (checked: boolean) => {
    setShowExtended(checked);
    if (finalBoss === RANDOM_FINAL_BOSS && checked) {
      // random stays random, of what is now listed
      dispatch(setFlag({ flag: "-fb", value: RANDOM_EXTENDED_FINAL_BOSS }));
    } else if (finalBoss === RANDOM_EXTENDED_FINAL_BOSS && !checked) {
      dispatch(setFlag({ flag: "-fb", value: RANDOM_FINAL_BOSS }));
    } else if (!checked && isExtendedFinalBoss(finalBoss)) {
      // the boss chosen is no longer listed: back to Kefka
      dispatch(setFlag({ flag: "-fb", value: null }));
    }
  };

  // Kefka, then Random, then the bosses Random draws from
  const options = [
    {
      value: showExtended ? RANDOM_EXTENDED_FINAL_BOSS : RANDOM_FINAL_BOSS,
      label: "Random",
    },
    ...finalBossOptions,
    ...(showExtended ? extendedFinalBossOptions : []),
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <FlagSelect
        flag="-fb"
        label="Final Boss"
        description={
          <>
            Change the boss on tier 4 of the final battle. See{" "}
            <a
              className="underline"
              href={FINAL_BOSS_README}
              target="_blank"
              rel="noreferrer"
            >
              this document
            </a>{" "}
            for details.
          </>
        }
        options={options}
        nullable
        nullableLabel="Kefka"
      />
      <div className="flex flex-col gap-1">
        <div
          className="flex items-center gap-4 flex-shrink cursor-pointer w-fit"
          onClick={() => onShowExtended(!showExtended)}
        >
          <div className="flex-shrink-0 flex items-center">
            <Switch checked={showExtended} onChange={onShowExtended} />
          </div>
          <InputLabel
            className="cursor-pointer"
            htmlFor="final-boss-extended"
            hideFlag
          >
            Include Extended Bosses
          </InputLabel>
        </div>
        <HelperText>
          Adds the extended bosses to the Final Boss list, and to those Random
          picks from
        </HelperText>
      </div>
    </div>
  );
};

export const Bosses = () => {
  return (
    <Card title={"Bosses"}>
      <div className="flex flex-col gap-6 h-full">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <FlagSubflagSelect
            className="h-full justify-between"
            nullable={{
              description: "Boss battles are unchanged",
              label: "Original",
            }}
            label="Boss Battles"
            options={battleOptions}
          />
          <FlagSubflagSelect
            className="h-full justify-between"
            defaultSelected={MIX_STATUES}
            label="Statue Battles"
            options={statueOptions}
          />
          <FlagSubflagSelect
            className="h-full justify-between"
            defaultSelected={SHUFFLE_DRAGONS}
            label="Dragon Battles"
            options={dragonOptions}
          />
        </div>

        <div className="border-t border-white/10" />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <FlagSelect
            flag="-oops"
            label="Oops All Boss"
            options={oopsOptions}
            nullable
            nullableLabel="Disabled"
          />
          <FlagSwitch
            flag="-who"
            helperText={"Bosses look like Imps and have the name '??????'"}
            label="Who's There?"
          />
        </div>

        <div className="border-t border-white/10" />

        <FinalBoss />

        {/* 
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-auto pt-4">
          (LEGACY) Flag -bmbd hidden per user request
          <FlagSwitch
            flag="-bmbd"
            label="Shuffle Bosses & Dragons Together"
            helperText="Shuffle/randomize bosses and dragons together"
          />
          <FlagRange
            flag="-rt"
            label="Rizopas Timer"
            helperText="Custom range for seconds before Rizopas will appear"
            min={5}
            max={60}
          />
        </div>
        */}
      </div>
    </Card>
  );
};

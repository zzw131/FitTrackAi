import React, { useState, useRef, useEffect, useLayoutEffect, useMemo } from 'react';
import { UserProfile, Gender, Goal } from '../types';
import { generateDietPlan } from '../services/geminiService';
import { ArrowRight, Loader2, Dumbbell, Activity, Timer, User, Coffee } from 'lucide-react';

interface PlanSetupProps {
  onPlanCreated: (profile: UserProfile) => void;
}

const WEEKDAYS = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
const DURATION_OPTIONS = Array.from({ length: 24 }, (_, i) => (i + 1) * 5); // 5 to 120 mins

const BrandLogo = ({ className }: { className?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 327.68 240.64" className={className} fill="currentColor">
    <g>
      <g>
        <path d="M204.80002,35.397717L204.80002,8.594286C204.80002,3.8477917,200.97951,0,196.26668,0L8.5333366,0C3.8205054,-0.000001311384,0.0000026041666,3.8477917,0.0000026041666,8.594286L0.0000026041666,77.348579C0.0000026041666,82.095062,3.8205054,85.942856,8.5333366,85.942856L69.70401,85.942856L5.4213367,186.65714C1.8793126,192.1992,-0.0028177083,198.65143,0.0000026041666,205.24231L0.0000026041666,232.04573C0.0000026041666,236.79224,3.8205054,240.64001,8.5333366,240.64001L196.26668,240.64001C200.97951,240.64001,204.80002,236.79224,204.80002,232.04573L204.80002,163.29143C204.80002,158.54494,200.97951,154.69716,196.26668,154.69716L135.09602,154.69716L199.37868,53.982857C202.9207,48.440834,204.80286,41.988602,204.80002,35.397717ZM187.73335,17.188572L187.73335,34.377144L17.066669,34.377144L17.066669,17.188572L187.73335,17.188572ZM17.066669,223.45143L17.066669,205.24231C17.063705,201.94557,18.005375,198.71805,19.778671,195.94704L89.992012,85.942856L112.37068,85.942856L44.021336,193.02231C42.333889,195.66685,42.214725,199.02832,43.710609,201.7874C45.206566,204.54648,48.078781,206.26285,51.200005,206.26285L187.73335,206.26285L187.73335,223.45143L17.066669,223.45143ZM187.73335,189.0743L66.829338,189.0743L77.802666,171.88571L187.73335,171.88571L187.73335,189.0743ZM88.773338,154.69716L135.17334,81.994858C136.86026,79.351089,136.9799,75.990799,135.48534,73.232117C133.99077,70.473434,131.12033,68.756302,128.00002,68.754288L17.066669,68.754288L17.066669,51.565712L180.63734,51.565712L114.80802,154.69716L88.773338,154.69716Z" />
      </g>
      <g>
        <path d="M327.68014571875,197.1205899375Q327.68014571875,198.1889499375,327.62773171875,199.2560199375Q327.57530171875,200.32308993750001,327.47058871875,201.3862989375Q327.36587571875,202.4495089375,327.20911371875,203.5062979375Q327.05235271875,204.5630879375,326.84391771875,205.6109159375Q326.63549771875,206.6587449375,326.37590771875,207.6950839375Q326.11631771875,208.7314219375,325.80619071875003,209.7537769375Q325.49606371875,210.7761309375,325.13613871875,211.7820319375Q324.77622271875,212.7879409375,324.36737871875,213.7749709375Q323.95854171875,214.7620009375,323.50176271875,215.7277869375Q323.04498271875,216.6935649375,322.54136671875,217.6357729375Q322.03774271875,218.5779799375,321.48849471875,219.4943389375Q320.93924671875,220.4106979375,320.34570271875,221.2990039375Q319.75215171875,222.1873089375,319.11573771875,223.0454249375Q318.47932471875,223.90353393750001,317.80155971875,224.72938493750001Q317.12379471875,225.5552369375,316.40632671875,226.34683193749999Q315.68886571875,227.1384279375,314.93342571875,227.89387493750002Q314.17797871875,228.64931493749998,313.38638271875,229.3667829375Q312.59478771875,230.0842439375,311.76893571875,230.7620089375Q310.94308471875,231.4397659375,310.08497571875,232.07618693749998Q309.22685971875,232.71260093749999,308.33855471875,233.3061449375Q307.45024871875,233.8996889375,306.53388971875,234.44893693749998Q305.61753071875,234.99818393750002,304.67532371875,235.50180793750002Q303.73311571875,236.00543193750002,302.76733371875,236.46220393750002Q301.80155171875,236.9189839375,300.81451771875,237.3278199375Q299.82748771875,237.7366639375,298.82158271875,238.0965879375Q297.81568171875,238.4565129375,296.79332771875,238.7666399375Q295.77097271875,239.0767669375,294.73463471875,239.33634993750002Q293.69829571875,239.59593993750002,292.65046671875,239.8043589375Q291.60263871875,240.01278693749998,290.54584871875,240.16955593749998Q289.48905971875,240.3263169375,288.42584971875,240.43103793749998Q287.36264071875,240.53575093749998,286.29557071875,240.58817293750002Q285.22850071875,240.6405949375,284.16014071875,240.6405949375Q283.09178571875,240.6405949375,282.02471571875003,240.58817293750002Q280.95764971875,240.53575093749998,279.89443571875,240.43103793749998Q278.83122271875,240.3263249375,277.77442971875,240.16956293750002Q276.71763571875,240.0128019375,275.66980771875,239.8043669375Q274.62197871875003,239.5959469375,273.58563971875003,239.3363569375Q272.54930271875,239.0767669375,271.52695071875,238.7666399375Q270.50459671875,238.4565129375,269.49869171875,238.0965879375Q268.49278671875,237.7366719375,267.50575471875,237.3278279375Q266.51872271875,236.91899093749998,265.55293871875,236.4622119375Q264.58715671875,236.00543193750002,263.64495071875,235.5018159375Q262.70274371875,234.9981919375,261.78638471875,234.44894393750002Q260.87002571875,233.89969593749998,259.98171971875,233.3061519375Q259.09341471875,232.71260093749999,258.23530171875,232.07618693749998Q257.37719171875,231.43977393749998,256.55134171875,230.7620089375Q255.72549171875,230.0842439375,254.93389171875,229.3667759375Q254.14229171875,228.64931493749998,253.38685071875,227.89387493750002Q252.63140871875,227.1384279375,251.91394471875,226.34683193749999Q251.19647971875,225.5552369375,250.51872251875,224.72938493750001Q249.84096431875,223.90353393750001,249.20454501875,223.0454249375Q248.56812621875,222.1873089375,247.97457931875,221.2990039375Q247.38103201875,220.4106979375,246.83178761875,219.4943389375Q246.28254321875,218.5779799375,245.77892401875,217.6357729375Q245.27530381875,216.6935649375,244.81852291875,215.7277829375Q244.36174151875,214.7620009375,243.95289941875,213.77496693749998Q243.54405741875,212.7879369375,243.18413901875,211.7820319375Q242.82422061875,210.7761309375,242.51409341875,209.7537769375Q242.20396591875,208.7314219375,241.94437661875,207.6950839375Q241.68478731875,206.6587449375,241.47636127875,205.6109159375Q241.26793533875,204.5630879375,241.11117499875,203.5062979375Q240.95441460875,202.4495089375,240.84969740875,201.3862989375Q240.74498020875,200.32308993750001,240.69255846375,199.2560199375Q240.64013671875,198.1889499375,240.64013671875,197.1205899375ZM302.08014271875,197.1205899375Q302.08014271875,196.6806789375,302.05855571875,196.24129493750002Q302.03697171875,195.8019139375,301.99385471875,195.3641209375Q301.95073271875,194.9263229375,301.88618471875,194.49117293749998Q301.82163271875,194.0560269375,301.73581271875,193.6245689375Q301.64998671875003,193.1931109375,301.54309871875,192.7663839375Q301.43621071875,192.3396569375,301.30850971875,191.9186899375Q301.18080871875,191.4977189375,301.03260771875,191.0835229375Q300.88440371875,190.6693269375,300.71605671875,190.2629009375Q300.54770671875,189.8564759375,300.35961871874997,189.4588009375Q300.17153571875,189.0611229375,299.96416471875,188.6731569375Q299.75678971875,188.2851869375,299.53063171875,187.9078639375Q299.30446971875,187.5305409375,299.06006671875,187.1647639375Q298.81566571875,186.7989919375,298.55361571875,186.4456519375Q298.29155771875,186.0923159375,298.01248171875,185.7522579375Q297.73340571875,185.4122029375,297.43798071875,185.08624993749999Q297.14255171875,184.7602979375,296.83148971875,184.4492339375Q296.52042371875,184.1381679375,296.19447371875,183.8427429375Q295.86852271875,183.5473179375,295.52846571875,183.2682419375Q295.18840771875,182.9891629375,294.83506771875,182.7271079375Q294.48172771875,182.4650539375,294.11595571875,182.2206519375Q293.75018271875,181.9762499375,293.37285971875,181.7500899375Q292.99553271875,181.5239319375,292.60756671875,181.3165589375Q292.21959671875,181.1091859375,291.82192271875,180.9211009375Q291.42424771875,180.7330129375,291.01782271875,180.5646649375Q290.61139671875003,180.3963199375,290.19720071874997,180.2481189375Q289.78300471875,180.0999179375,289.36203771875,179.9722179375Q288.94107071875,179.8445189375,288.51434371875,179.7376289375Q288.08761171875,179.63073893749998,287.65615471875003,179.5449159375Q287.22469671875,179.4590949375,286.78954671875,179.3945469375Q286.35440071875,179.3299979375,285.91661071875,179.2868809375Q285.47881271875,179.2437589375,285.03943671875,179.2221759375Q284.60005171875,179.2005879375,284.16014071875,179.2005879375Q283.72022971875,179.2005879375,283.28084571875,179.2221739375Q282.84146471875,179.2437589375,282.40367171875,179.2868809375Q281.96587371875,179.3299979375,281.53072371875,179.3945469375Q281.09557771875,179.4590949375,280.66411971875,179.5449159375Q280.23266171875,179.63073893749998,279.80593471875,179.7376289375Q279.37920771875,179.8445209375,278.95824071875,179.9722199375Q278.53726971875,180.0999179375,278.12307371875,180.2481189375Q277.70887771875,180.3963199375,277.30245171875,180.5646649375Q276.89602671875,180.7330129375,276.49835171875,180.9210989375Q276.10067371875,181.1091859375,275.71270771875,181.3165589375Q275.32473771875,181.5239319375,274.94741471875,181.7500919375Q274.57009171875,181.9762499375,274.20431471874997,182.2206519375Q273.83854271875,182.4650539375,273.48520271875,182.7271079375Q273.13186671875,182.9891629375,272.79180871875,183.2682419375Q272.45175371875,183.5473179375,272.12580071875,183.8427429375Q271.79984871875,184.1381679375,271.48878471875,184.4492339375Q271.17771871875,184.7602979375,270.88229371875,185.08624993749999Q270.58686871875,185.4122029375,270.30779271875,185.7522579375Q270.02871371875,186.0923159375,269.76665871875,186.4456559375Q269.50460271875,186.7989919375,269.26020071875,187.1647639375Q269.01579671875,187.53053693750002,268.78963871875,187.9078599375Q268.56348071875,188.2851869375,268.35610971875,188.6731569375Q268.14873471875,189.0611189375,267.96064771875,189.4587939375Q267.77256171875,189.85646793749999,267.60421571875,190.2628979375Q267.43586871875,190.6693189375,267.28766871875,191.0835189375Q267.13946571875,191.4977149375,267.01176671875,191.91868593750002Q266.88406771875,192.3396529375,266.77717571875,192.7663799375Q266.67028771875,193.1931109375,266.58446471875,193.6245689375Q266.49864171875,194.0560269375,266.43409371875,194.4911769375Q266.36954671875003,194.9263269375,266.32642971875,195.36412393749998Q266.28330971875,195.8019179375,266.26172271875,196.2412989375Q266.24013871875,196.6806789375,266.24013871875,197.1205899375Q266.24013871875,197.5605009375,266.26172271875,197.9998819375Q266.28330771875,198.4392619375,266.32642771875,198.8770599375Q266.36954471875,199.31484993750001,266.43409371875,199.7500039375Q266.49864171875,200.1851499375,266.58446471875,200.6166079375Q266.67028771875,201.0480649375,266.77717571875,201.4747929375Q266.88406771875,201.90151993749998,267.01176871875,202.3224869375Q267.13946771875,202.7434579375,267.28766971875,203.15765393750002Q267.43586871875,203.5718499375,267.60421571875,203.9782749375Q267.77256171875,204.38470093749999,267.96064971875,204.7823749375Q268.14873471875,205.1800499375,268.35610971875,205.5680159375Q268.56348071875,205.95598193749998,268.78963871875,206.3333049375Q269.01579671875,206.7106319375,269.26020071875,207.0764049375Q269.50460271875,207.4421769375,269.76665871875,207.7955169375Q270.02871371875,208.1488569375,270.30779271875,208.4889149375Q270.58686871875,208.8289719375,270.88229371875,209.1549229375Q271.17771871875,209.4808729375,271.48878471875,209.7919389375Q271.79984871875,210.10300093749998,272.12580071875,210.3984299375Q272.45175371875,210.6938549375,272.79180871875,210.97293493749999Q273.13186671875,211.2520099375,273.48520671875,211.5140649375Q273.83854271875,211.7761189375,274.20431471874997,212.02051893750001Q274.57008771875,212.2649229375,274.94741071875,212.4910809375Q275.32473771875,212.71723893749999,275.71270771875,212.9246179375Q276.10066971875,213.1319889375,276.49834471875,213.32007193750002Q276.89601871875,213.5081559375,277.30244871875,213.6765059375Q277.70886971875,213.8448529375,278.12306971875,213.9930569375Q278.53726571875,214.1412579375,278.95823671875,214.2689589375Q279.37920371875,214.3966599375,279.80593071875,214.5035479375Q280.23266171875,214.6104359375,280.66411971875,214.6962619375Q281.09557771875,214.7820819375,281.53072771875,214.8466339375Q281.96587771875,214.9111819375,282.40367471875,214.95430393750001Q282.84146871875,214.9974209375,283.28084971875,215.0190049375Q283.72022971875,215.0405879375,284.16014071875,215.04059193749998Q284.60005171875,215.0405879375,285.03943271875,215.0190049375Q285.47881271875,214.9974209375,285.91661071875,214.95430393750001Q286.35440071875,214.9111819375,286.78955471874997,214.8466339375Q287.22470071875,214.7820819375,287.65615871875,214.6962619375Q288.08761571875,214.6104359375,288.51434371875,214.5035479375Q288.94107071875,214.3966599375,289.36203771875,214.2689589375Q289.78300871875,214.1412579375,290.19720471875,213.9930569375Q290.61140071875,213.8448529375,291.01782571875,213.6765059375Q291.42425171875,213.5081559375,291.82192571875,213.3200679375Q292.21960071875003,213.1319849375,292.60756671875,212.9246139375Q292.99553271875,212.71723893749999,293.37285571875,212.4910809375Q293.75018271875,212.2649189375,294.11595571875,212.0205159375Q294.48172771875,211.77611493749998,294.83506771875,211.5140649375Q295.18840771875,211.2520069375,295.52846571875,210.9729309375Q295.86852271875,210.6938549375,296.19447371875,210.3984299375Q296.52042371875,210.10300093749998,296.83148971875,209.7919389375Q297.14255171875,209.4808729375,297.43798071875,209.1549229375Q297.73340571875,208.8289719375,298.01248571875,208.4889149375Q298.29156071875,208.1488569375,298.55361571875,207.7955169375Q298.81566971875,207.4421769375,299.06006971875,207.0764049375Q299.30447371875,206.7106319375,299.53063171875,206.3333089375Q299.75678971875,205.95598193749998,299.96416871875,205.5680159375Q300.17153971875,205.18004593749998,300.35962271875,204.7823719375Q300.54770671875,204.3846969375,300.71605671875,203.97827193749998Q300.88440371875,203.5718459375,301.03260771875,203.1576499375Q301.18080871875,202.7434539375,301.30850971875,202.3224869375Q301.43621071875,201.90151993749998,301.54309871875,201.4747929375,301.73581271875,200.6166039375Q301.82163271875,200.1851459375,301.88618471875,199.7499959375Q301.95073271875,199.31484993750001,301.99385471875,198.8770599375Q302.03697171875,198.4392619375,302.05855971875,197.99988593749998Q302.08014271875,197.5605009375,302.08014271875,197.1205899375Z" />
      </g>
      <g>
        <ellipse cx="291.83972692489624" cy="194.55945348739624" rx="5.12000036239624" ry="5.12000036239624" />
      </g>
    </g>
  </svg>
)

// --- Reusable Scroll Wheel Picker (With Drag Support & Infinite Loop) ---
const ScrollPicker = ({
  items,
  value,
  onChange,
  suffix
}: {
  items: number[];
  value: number;
  onChange: (val: number) => void;
  suffix: string;
}) => {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const ITEM_HEIGHT = 56; // px
  const [paddingY, setPaddingY] = useState(0);

  // Triple the items for infinite scroll simulation
  // [Set 0] [Set 1 (Active Middle)] [Set 2]
  const loopedItems = useMemo(() => [...items, ...items, ...items], [items]);
  const singleSetHeight = items.length * ITEM_HEIGHT;

  // Drag State
  const [isDragging, setIsDragging] = useState(false);
  const startY = useRef(0);
  const startScrollTop = useRef(0);

  // Calculate padding based on WRAPPER height to prevent resize loop
  useLayoutEffect(() => {
    if (!wrapperRef.current) return;
    
    const updatePadding = () => {
      const h = wrapperRef.current?.clientHeight || 0;
      if (h > ITEM_HEIGHT) {
        setPaddingY((h - ITEM_HEIGHT) / 2);
      }
    };

    updatePadding();
    const resizeObserver = new ResizeObserver(updatePadding);
    resizeObserver.observe(wrapperRef.current);

    return () => resizeObserver.disconnect();
  }, [ITEM_HEIGHT]);

  // Initial scroll position - Start in Middle Set (Set 1)
  // useLayoutEffect ensures this happens before paint to avoid jumps
  useLayoutEffect(() => {
    if (containerRef.current && paddingY > 0) {
      const index = items.indexOf(value);
      if (index !== -1) {
        // Offset by one full set length to land in Set 1
        containerRef.current.scrollTop = (index + items.length) * ITEM_HEIGHT;
      }
    }
  }, [paddingY]); // Run when padding is calculated and layout is ready

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const scrollTop = e.currentTarget.scrollTop;
    
    // Infinite Loop Logic
    // If we scroll into Set 0 (near top), jump forward to Set 1
    if (scrollTop < singleSetHeight * 0.5) {
      e.currentTarget.scrollTop += singleSetHeight;
      return;
    }
    // If we scroll into Set 2 (near bottom), jump backward to Set 1
    if (scrollTop > singleSetHeight * 2.5) {
      e.currentTarget.scrollTop -= singleSetHeight;
      return;
    }

    // Determine value based on current visual position
    const index = Math.round(e.currentTarget.scrollTop / ITEM_HEIGHT);
    const item = loopedItems[index];
    
    if (item !== undefined && item !== value) {
       onChange(item);
    }
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    startY.current = e.pageY;
    if (containerRef.current) {
      startScrollTop.current = containerRef.current.scrollTop;
      containerRef.current.style.scrollSnapType = 'none';
      containerRef.current.style.cursor = 'grabbing';
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging || !containerRef.current) return;
    e.preventDefault();
    const y = e.pageY;
    const walk = (y - startY.current) * 1.5;
    containerRef.current.scrollTop = startScrollTop.current - walk;
  };

  const handleMouseUpOrLeave = () => {
    if (!isDragging || !containerRef.current) return;
    setIsDragging(false);
    containerRef.current.style.scrollSnapType = 'y mandatory';
    containerRef.current.style.cursor = 'grab';
  };

  return (
    // Outer wrapper: Relative, hidden overflow. Acts as the stable anchor.
    <div ref={wrapperRef} className="relative h-full w-full overflow-hidden">
      {/* Inner scroll container: Absolute inset-0. Taking it out of flow prevents padding from expanding the parent. */}
      <div
        ref={containerRef}
        onScroll={handleScroll}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUpOrLeave}
        onMouseLeave={handleMouseUpOrLeave}
        style={{ paddingTop: paddingY, paddingBottom: paddingY }}
        className="absolute inset-0 overflow-y-auto overflow-x-hidden snap-y snap-mandatory [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] z-20 overscroll-contain touch-pan-y cursor-grab active:cursor-grabbing"
      >
        {loopedItems.map((item, i) => (
          <div
            key={i} // Use index as key since items are repeated
            className={`h-[56px] flex items-center justify-center snap-center transition-all duration-200 select-none ${item === value ? 'text-slate-800 font-bold text-2xl scale-110' : 'text-slate-300 text-lg scale-90'}`}
            onClick={() => {
              if (!isDragging && containerRef.current) {
                containerRef.current.scrollTo({
                  top: i * ITEM_HEIGHT,
                  behavior: 'smooth'
                });
                onChange(item);
              }
            }}
          >
            {item}{suffix && <span className="text-xs ml-0.5 font-medium text-slate-400 mt-1.5">{suffix}</span>}
          </div>
        ))}
      </div>
    </div>
  )
}

const PlanSetup: React.FC<PlanSetupProps> = ({ onPlanCreated }) => {
  const [loading, setLoading] = useState(false);
  
  // Basic Stats
  const [formData, setFormData] = useState({
    age: 25,
    height: 175,
    weight: 70,
    gender: Gender.MALE,
    goal: Goal.LOSE_WEIGHT,
  });

  // Detailed Workout Stats
  const [workoutStats, setWorkoutStats] = useState({
    daysPerWeek: 0,
    selectedDays: [] as string[],
    durationPerSession: 60,
    types: ['力量训练'] as string[],
  });

  const handleStatChange = (field: string, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const toggleWorkoutType = (type: string) => {
    setWorkoutStats(prev => {
      if (type === '休息日') {
        const isSelected = prev.types.includes('休息日');
        return { 
           ...prev, 
           types: isSelected ? [] : ['休息日'],
        };
      } else {
        let newTypes = prev.types.filter(t => t !== '休息日');
        if (newTypes.includes(type)) {
           newTypes = newTypes.filter(t => t !== type);
        } else {
           newTypes.push(type);
        }
        return { ...prev, types: newTypes };
      }
    });
  };

  const toggleDay = (day: string) => {
    setWorkoutStats(prev => {
      const isSameDay = prev.selectedDays.includes(day) && prev.selectedDays.length === 1;
      
      if (isSameDay) {
         return { ...prev, selectedDays: [], daysPerWeek: 0 };
      }
      
      return {
        ...prev,
        selectedDays: [day],
        daysPerWeek: 1
      };
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (workoutStats.daysPerWeek > 0 && workoutStats.types.length === 0) {
        alert("请选择至少一种训练类型，或者取消选择所有运动日期。");
        setLoading(false);
        return;
      }

      const targets = await generateDietPlan(
        formData.age,
        formData.height,
        formData.weight,
        formData.gender,
        workoutStats,
        formData.goal
      );

      const completeProfile: UserProfile = {
        ...formData,
        workoutDetails: workoutStats,
        targetCalories: targets.targetCalories || 2000,
        targetProtein: targets.targetProtein || 150,
        targetCarbs: targets.targetCarbs || 200,
        targetFat: targets.targetFat || 65,
      };

      onPlanCreated(completeProfile);
    } catch (error) {
      alert("生成计划时出错，请检查网络或 API Key。");
    } finally {
      setLoading(false);
    }
  };

  // --- Horizontal Slider Logic (Drag & Scroll & Infinite) ---
  const ITEM_WIDTH = 80; // px
  // Triple the items: [Set 0] [Set 1 (Active)] [Set 2]
  const loopedDurationOptions = useMemo(() => [...DURATION_OPTIONS, ...DURATION_OPTIONS, ...DURATION_OPTIONS], []);
  const singleSetWidth = DURATION_OPTIONS.length * ITEM_WIDTH;
  
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const startX = useRef(0);
  const startScrollLeft = useRef(0);

  // Initial scroll to center set
  // useLayoutEffect ensures this happens before paint, establishing the infinite loop "connection" immediately
  useLayoutEffect(() => {
    if (scrollContainerRef.current) {
      const index = DURATION_OPTIONS.indexOf(workoutStats.durationPerSession);
      if (index !== -1) {
        scrollContainerRef.current.scrollLeft = (index + DURATION_OPTIONS.length) * ITEM_WIDTH;
      }
    }
  }, []); // Run once

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const scrollLeft = e.currentTarget.scrollLeft;
    
    // Infinite Loop Logic
    if (scrollLeft < singleSetWidth * 0.5) {
      e.currentTarget.scrollLeft += singleSetWidth;
      return;
    }
    if (scrollLeft > singleSetWidth * 2.5) {
      e.currentTarget.scrollLeft -= singleSetWidth;
      return;
    }

    const index = Math.round(e.currentTarget.scrollLeft / ITEM_WIDTH);
    const val = loopedDurationOptions[index];
    if (val && workoutStats.durationPerSession !== val) {
       setWorkoutStats(prev => ({ ...prev, durationPerSession: val }));
    }
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    startX.current = e.pageX;
    if (scrollContainerRef.current) {
      startScrollLeft.current = scrollContainerRef.current.scrollLeft;
      scrollContainerRef.current.style.scrollSnapType = 'none';
      scrollContainerRef.current.style.cursor = 'grabbing';
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging || !scrollContainerRef.current) return;
    e.preventDefault();
    const x = e.pageX;
    const walk = (x - startX.current) * 1.5;
    scrollContainerRef.current.scrollLeft = startScrollLeft.current - walk;
  };

  const handleMouseUpOrLeave = () => {
    if (!isDragging || !scrollContainerRef.current) return;
    setIsDragging(false);
    scrollContainerRef.current.style.scrollSnapType = 'x mandatory';
    scrollContainerRef.current.style.cursor = 'grab';
  };

  return (
    <div className="w-full md:w-[85%] max-w-7xl mx-auto min-h-screen md:min-h-fit bg-white md:bg-transparent flex flex-col md:block">
      
      {/* Header Section */}
      <div className="text-center md:text-left pt-12 md:pt-0 mb-8 md:mb-10 px-6 md:px-0">
        <div className="flex flex-col md:flex-row items-center gap-4 md:gap-6">
          <a 
            href="https://www.mywebzzw.top/" 
            target="_blank" 
            rel="noopener noreferrer"
            className="hover:scale-105 transition-transform group"
          >
            <BrandLogo className="w-16 h-16 text-slate-800 group-hover:text-blue-600 transition-colors" />
          </a>
          <div className="text-center md:text-left h-16 flex flex-col justify-center">
            <h1 className="text-3xl md:text-5xl font-bold tracking-tight text-slate-800 mb-1 leading-none">
              FitTrack AI
            </h1>
            <p className="text-slate-500 font-medium text-lg tracking-wide leading-none">
              为您打造专属的营养计划
            </p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="flex-1 md:flex-none glass-panel rounded-t-[2.5rem] md:rounded-[2.5rem] p-6 md:p-12 transition-all duration-500 shadow-2xl shadow-blue-900/5 border-b-0 md:border-b border-white/80">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-16 mb-10">
          
          {/* LEFT COLUMN: Personal Info */}
          <div className="space-y-10 h-full flex flex-col">
            
            <div className="space-y-6 flex-1 flex flex-col min-h-0">
              <h3 className="text-sm font-bold text-slate-800 uppercase tracking-widest flex items-center gap-2 border-b border-slate-100 pb-2">
                <span className="p-1.5 bg-indigo-100 rounded-lg text-indigo-600"><User size={14} /></span> 
                基础信息
              </h3>
              
              <div className="space-y-3">
                 <label className="text-xs font-bold text-slate-400 uppercase tracking-widest ml-1">性别</label>
                 <div 
                   className="relative h-14 w-full bg-slate-50 border border-slate-100 rounded-[2rem] p-1.5 cursor-pointer shadow-inner flex items-center"
                   onClick={() => handleStatChange('gender', formData.gender === Gender.MALE ? Gender.FEMALE : Gender.MALE)}
                 >
                   <div 
                     className={`absolute top-1.5 bottom-1.5 w-[calc(50%-6px)] rounded-[1.7rem] transition-all duration-500 ease-out shadow-md z-10 
                     ${formData.gender === Gender.MALE 
                        ? 'left-1.5 bg-blue-500' 
                        : 'left-[calc(50%+3px)] bg-pink-400'
                     }`}
                   ></div>
                   <div className="flex-1 flex items-center justify-center relative z-20">
                     <span className={`font-bold text-lg transition-colors duration-300 ${formData.gender === Gender.MALE ? 'text-white' : 'text-slate-400'}`}>
                       ♂ 男
                     </span>
                   </div>
                   <div className="flex-1 flex items-center justify-center relative z-20">
                     <span className={`font-bold text-lg transition-colors duration-300 ${formData.gender === Gender.FEMALE ? 'text-white' : 'text-slate-400'}`}>
                       ♀ 女
                     </span>
                   </div>
                 </div>
              </div>
              
              {/* Unified Scroll Picker Container */}
              <div className="mt-6 flex-1 flex flex-col min-h-[300px] min-h-0">
                 <div className="flex justify-between px-6 mb-2">
                   <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">年龄 (岁)</span>
                   <span className="text-xs font-bold text-slate-400 uppercase tracking-widest text-center">身高 (cm)</span>
                   <span className="text-xs font-bold text-slate-400 uppercase tracking-widest text-right">体重 (kg)</span>
                 </div>
                 
                 <div className="relative flex-1 w-full bg-slate-50/50 rounded-[2rem] border border-slate-100 overflow-hidden shadow-inner group min-h-0">
                    <div className="absolute top-1/2 left-4 right-4 -translate-y-1/2 h-[56px] bg-white rounded-xl shadow-sm border border-slate-200/60 z-0 pointer-events-none"></div>

                    <div className="absolute top-0 left-0 right-0 h-28 bg-gradient-to-b from-slate-50 via-slate-50/80 to-transparent z-10 pointer-events-none"></div>
                    <div className="absolute bottom-0 left-0 right-0 h-28 bg-gradient-to-t from-slate-50 via-slate-50/80 to-transparent z-10 pointer-events-none"></div>

                    <div className="grid grid-cols-3 h-full w-full relative z-20">
                      <div className="relative h-full overflow-hidden">
                        <ScrollPicker 
                          suffix="" 
                          items={Array.from({length: 86}, (_, i) => i + 15)} 
                          value={formData.age}
                          onChange={(v) => handleStatChange('age', v)}
                        />
                      </div>
                      <div className="relative h-full overflow-hidden border-l border-r border-slate-200/10">
                        <ScrollPicker 
                          suffix="" 
                          items={Array.from({length: 101}, (_, i) => i + 130)} 
                          value={formData.height}
                          onChange={(v) => handleStatChange('height', v)}
                        />
                      </div>
                      <div className="relative h-full overflow-hidden">
                        <ScrollPicker 
                          suffix="" 
                          items={Array.from({length: 121}, (_, i) => i + 30)} 
                          value={formData.weight}
                          onChange={(v) => handleStatChange('weight', v)}
                        />
                      </div>
                    </div>
                 </div>
              </div>

            </div>
          </div>

          {/* RIGHT COLUMN: Workout Routine */}
          <div className="space-y-10 flex flex-col h-full">
             <div className="flex-1 flex flex-col justify-between gap-6 min-h-0">
                
                <div className="space-y-8">
                  <h3 className="text-sm font-bold text-slate-800 uppercase tracking-widest flex items-center gap-2 border-b border-slate-100 pb-2">
                    <span className="p-1.5 bg-blue-100 rounded-lg text-blue-600"><Dumbbell size={14} /></span> 
                    每周运动安排
                  </h3>

                  <div className="space-y-4">
                    <div className="flex justify-between items-center px-1">
                      <span className="text-slate-500 font-medium text-sm">选择一天 (方便导出记录)</span>
                      <span className="text-blue-600 font-bold bg-blue-50 px-3 py-1 rounded-lg text-sm">
                        {workoutStats.selectedDays.length > 0 ? workoutStats.selectedDays[0] : '未选择'}
                      </span>
                    </div>
                    
                    <div className="flex justify-between items-center gap-1 overflow-x-auto py-4 px-2 -mx-2 scrollbar-hide">
                      {WEEKDAYS.map((day) => {
                        const isSelected = workoutStats.selectedDays.includes(day);
                        return (
                          <button
                            key={day}
                            type="button"
                            onClick={() => toggleDay(day)}
                            className={`
                              w-11 h-11 flex-shrink-0 rounded-full flex items-center justify-center text-sm font-bold transition-all duration-300
                              ${isSelected 
                                ? 'bg-blue-500 text-white shadow-lg shadow-blue-500/30 scale-110 z-10' 
                                : 'bg-white text-slate-400 hover:bg-slate-50 hover:text-slate-600 border border-slate-100'}
                            `}
                          >
                            {day.replace('周', '')}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className={`space-y-4 transition-all duration-500 ${workoutStats.daysPerWeek === 0 ? 'opacity-50 pointer-events-none grayscale' : 'opacity-100'}`}>
                   <span className="text-slate-500 font-medium text-sm block px-1">训练类型</span>
                   <div className="grid grid-cols-3 gap-3">
                     {[
                        { id: '力量训练', label: '力量训练', icon: Dumbbell },
                        { id: '有氧运动', label: '有氧运动', icon: Activity },
                        { id: '休息日', label: '休息日', icon: Coffee }
                     ].map((type) => {
                       const isSelected = workoutStats.types.includes(type.id);
                       const Icon = type.icon;
                       return (
                         <button
                           key={type.id}
                           type="button"
                           onClick={() => toggleWorkoutType(type.id)}
                           className={`h-20 px-2 rounded-2xl text-sm font-bold transition-all border flex flex-col items-center justify-center gap-2 ${
                             isSelected
                               ? 'bg-blue-500 text-white border-blue-500 shadow-xl shadow-blue-500/20 scale-[1.05] z-10' 
                               : 'bg-white text-slate-500 border-slate-100 hover:border-slate-200'
                           }`}
                         >
                           <Icon size={20} strokeWidth={2} />
                           <span className="text-xs">{type.label}</span>
                         </button>
                       );
                     })}
                   </div>
                </div>

                <div className={`space-y-4 transition-all duration-500 ${workoutStats.daysPerWeek === 0 || workoutStats.types.includes('休息日') ? 'opacity-50 pointer-events-none' : 'opacity-100'}`}>
                  <div className="flex justify-between items-center px-1">
                    <span className="text-slate-500 font-medium flex items-center gap-1.5 text-sm">
                      <Timer size={16}/> 单次时长 (分钟)
                    </span>
                    <span className="text-blue-600 font-bold bg-blue-50 px-3 py-1 rounded-lg text-sm">
                       {workoutStats.durationPerSession}
                    </span>
                  </div>
                  
                  <div 
                    className="relative h-28 w-full rounded-[1.5rem] bg-slate-50/50 border border-slate-100 overflow-hidden shadow-inner group select-none"
                    onMouseDown={handleMouseDown}
                    onMouseLeave={handleMouseUpOrLeave}
                    onMouseUp={handleMouseUpOrLeave}
                    onMouseMove={handleMouseMove}
                  >
                     <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[80px] h-[70%] bg-white rounded-2xl shadow-sm border border-slate-200/60 pointer-events-none z-10 transition-transform duration-200 scale-95 group-hover:scale-100"></div>
                     <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-1 h-8 bg-blue-500/20 rounded-full z-10 pointer-events-none"></div>

                     <div 
                       ref={scrollContainerRef}
                       onScroll={handleScroll}
                       className="h-full w-full overflow-x-auto overflow-y-hidden snap-x snap-mandatory flex items-center cursor-grab active:cursor-grabbing [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]" 
                       style={{ 
                         scrollBehavior: isDragging ? 'auto' : 'smooth',
                         paddingLeft: `calc(50% - ${ITEM_WIDTH / 2}px)`,
                         paddingRight: `calc(50% - ${ITEM_WIDTH / 2}px)`
                       }}
                     >
                       {loopedDurationOptions.map((min, i) => (
                         <div 
                           key={i} // Use index because values are repeated
                           style={{ width: `${ITEM_WIDTH}px` }}
                           className={`flex-shrink-0 h-full flex flex-col items-center justify-center snap-center transition-all duration-300 z-20 relative
                             ${workoutStats.durationPerSession === min ? 'text-slate-800 scale-110' : 'text-slate-400 scale-90 opacity-50'}
                           `}
                         >
                           <span className={`text-2xl font-bold tracking-tight`}>
                             {min}
                           </span>
                         </div>
                       ))}
                     </div>
                     
                     <div className="absolute top-0 bottom-0 left-0 w-16 bg-gradient-to-r from-slate-50 via-slate-50/80 to-transparent pointer-events-none z-20"></div>
                     <div className="absolute top-0 bottom-0 right-0 w-16 bg-gradient-to-l from-slate-50 via-slate-50/80 to-transparent pointer-events-none z-20"></div>
                  </div>
                </div>
             </div>
          </div>

        </div>

        <div className="pt-2">
          <button 
            type="submit" 
            disabled={loading}
            className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-6 px-6 rounded-[1.5rem] transition-all shadow-xl shadow-blue-500/30 hover:shadow-blue-500/40 hover:-translate-y-1 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none disabled:shadow-none"
          >
            {loading ? <Loader2 className="animate-spin" /> : <>计算当天热量 <ArrowRight size={20} strokeWidth={2.5} /></>}
          </button>
        </div>
      </form>
    </div>
  );
};

export default PlanSetup;
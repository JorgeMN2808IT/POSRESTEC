/**
 * RestTEC POS — Executive Dark UI · Figma Plugin API Builder
 *
 * Crea en cualquier archivo Figma Design:
 *   1. Colección de variables "RestTEC Dark Tokens" (colores, radios, espaciados)
 *   2. Componentes reutilizables (TableCard/Available, Occupied, Reserved, Selected,
 *      OrderItemRow, Button/Primary, Button/Ghost, KeypadKey/Default, KeypadKey/Clear)
 *   3. Las 3 pantallas principales sincronizadas con la app web:
 *      - Plano de mesas + Comanda lateral (1440 × 900)
 *      - Dividir cuenta (1080 × 760)
 *      - Facturación 3 columnas (1280 × 820) + Confirmar pago (440 × 480)
 *
 * Uso rápido (1 minuto):
 *   1. Abre tu archivo de Figma (ej. https://www.figma.com/design/hBGaM1cCkbnCSeGaRH5pNc)
 *   2. Ejecuta el plugin "Scripter" (Plugins → Scripter) o crea un Development Plugin local
 *   3. Pega este script completo y pulsa Run.
 */
(async () => {
  const available = await figma.listAvailableFontsAsync();
  const hasDM = available.some(
    (f) => f.fontName.family === "DM Sans" && f.fontName.style === "Bold"
  );
  const FAMILY = hasDM ? "DM Sans" : "Inter";
  const SEMI = hasDM ? "SemiBold" : "Semi Bold";

  await Promise.all([
    figma.loadFontAsync({ family: FAMILY, style: "Regular" }),
    figma.loadFontAsync({ family: FAMILY, style: "Medium" }),
    figma.loadFontAsync({ family: FAMILY, style: SEMI }),
    figma.loadFontAsync({ family: FAMILY, style: "Bold" }),
  ]);

  const hex = (h) => {
    const s = h.replace("#", "");
    return {
      r: parseInt(s.slice(0, 2), 16) / 255,
      g: parseInt(s.slice(2, 4), 16) / 255,
      b: parseInt(s.slice(4, 6), 16) / 255,
    };
  };

  const page = figma.currentPage;
  page.name = "POS Screens — Executive Dark";
  page.backgrounds = [{ type: "SOLID", color: hex("#080A0E") }];

  // ── 1. Variables ──────────────────────────────────────────────────────────
  const col = figma.variables.createVariableCollection("RestTEC Dark Tokens");
  const modeId = col.modes[0].modeId;
  col.renameMode(modeId, "Executive Dark");

  const colorDefs = [
    ["bg/paper", "#0D1015", ["FRAME_FILL", "SHAPE_FILL"]],
    ["bg/sidebar", "#11151C", ["FRAME_FILL", "SHAPE_FILL"]],
    ["bg/surface", "#151921", ["FRAME_FILL", "SHAPE_FILL"]],
    ["bg/raised", "#1C222D", ["FRAME_FILL", "SHAPE_FILL"]],
    ["bg/hover", "#242C3A", ["FRAME_FILL", "SHAPE_FILL"]],
    ["border/default", "#283140", ["STROKE_COLOR"]],
    ["border/strong", "#374357", ["STROKE_COLOR"]],
    ["text/ink", "#F2F5F9", ["TEXT_FILL", "SHAPE_FILL"]],
    ["text/muted", "#93A0B3", ["TEXT_FILL", "SHAPE_FILL"]],
    ["text/subtle", "#68758A", ["TEXT_FILL", "SHAPE_FILL"]],
    ["accent/green", "#22C572", ["FRAME_FILL", "SHAPE_FILL", "TEXT_FILL", "STROKE_COLOR"]],
    ["accent/green-solid", "#1E9E5A", ["FRAME_FILL", "SHAPE_FILL"]],
    ["accent/green-soft", "#162F25", ["FRAME_FILL", "SHAPE_FILL"]],
    ["accent/amber", "#E59A36", ["FRAME_FILL", "SHAPE_FILL", "TEXT_FILL", "STROKE_COLOR"]],
    ["accent/amber-bg", "#2A2116", ["FRAME_FILL", "SHAPE_FILL"]],
    ["accent/amber-border", "#A16D24", ["STROKE_COLOR"]],
    ["accent/amber-pill", "#3A2B16", ["FRAME_FILL", "SHAPE_FILL"]],
    ["accent/amber-clear", "#B85D14", ["FRAME_FILL", "SHAPE_FILL"]],
    ["accent/indigo", "#A29BFE", ["TEXT_FILL", "SHAPE_FILL"]],
    ["accent/indigo-bg", "#1E1D30", ["FRAME_FILL", "SHAPE_FILL"]],
    ["accent/indigo-border", "#6359A8", ["STROKE_COLOR"]],
    ["accent/danger", "#EF5350", ["FRAME_FILL", "SHAPE_FILL", "TEXT_FILL"]],
  ];

  const vars = {};
  for (const [name, value, scopes] of colorDefs) {
    const v = figma.variables.createVariable(name, col, "COLOR");
    v.setValueForMode(modeId, hex(value));
    v.scopes = scopes;
    vars[name] = v;
  }

  const floatDefs = [
    ["radius/sm", 6, ["CORNER_RADIUS"]],
    ["radius/md", 10, ["CORNER_RADIUS"]],
    ["radius/lg", 12, ["CORNER_RADIUS"]],
    ["radius/xl", 16, ["CORNER_RADIUS"]],
    ["space/xs", 6, ["GAP"]],
    ["space/sm", 10, ["GAP"]],
    ["space/md", 14, ["GAP"]],
    ["space/lg", 20, ["GAP"]],
  ];
  for (const [name, value, scopes] of floatDefs) {
    const v = figma.variables.createVariable(name, col, "FLOAT");
    v.setValueForMode(modeId, value);
    v.scopes = scopes;
    vars[name] = v;
  }

  const paint = (colorVar, opacity = 1) =>
    figma.variables.setBoundVariableForPaint(
      { type: "SOLID", color: { r: 0, g: 0, b: 0 }, opacity },
      "color",
      colorVar
    );

  const solid = (h, opacity = 1) => ({ type: "SOLID", color: hex(h), opacity });

  const makeText = (str, size, weight, colorVar) => {
    const t = figma.createText();
    t.fontName = {
      family: FAMILY,
      style: weight === "SemiBold" ? SEMI : weight,
    };
    t.fontSize = size;
    t.characters = str;
    t.fills = [colorVar ? paint(colorVar) : solid("#F2F5F9")];
    return t;
  };

  const makeAuto = (dir, props = {}) => {
    const f = figma.createFrame();
    f.layoutMode = dir;
    f.primaryAxisSizingMode = "AUTO";
    f.counterAxisSizingMode = "AUTO";
    f.fills = [];
    for (const [k, v] of Object.entries(props)) {
      if (k === "width" || k === "height") continue;
      f[k] = v;
    }
    if (props.width || props.height) {
      f.resize(props.width ?? f.width, props.height ?? f.height);
    }
    return f;
  };

  // ── 2. Components Board (x: 0, y: 0) ──────────────────────────────────────
  const compBoard = makeAuto("VERTICAL", {
    name: "RestTEC Components",
    itemSpacing: 26,
    paddingTop: 32,
    paddingBottom: 32,
    paddingLeft: 32,
    paddingRight: 32,
    cornerRadius: 16,
  });
  compBoard.fills = [paint(vars["bg/surface"])];
  compBoard.strokes = [paint(vars["border/default"])];
  compBoard.strokeWeight = 1;
  compBoard.x = 0;
  compBoard.y = 0;
  page.appendChild(compBoard);

  compBoard.appendChild(
    makeText("RestTEC POS · Executive Dark Components", 20, "Bold", vars["text/ink"])
  );

  function buildTableCard(name, bgVar, strokeVar, strokeW, dotVar, chipText, chipInk, titleText, guests, items, pillText, pillBg, pillInk, glow = false) {
    const c = figma.createComponent();
    c.name = name;
    c.layoutMode = "VERTICAL";
    c.primaryAxisAlignItems = "SPACE_BETWEEN";
    c.counterAxisAlignItems = "CENTER";
    c.paddingTop = 10;
    c.paddingBottom = 10;
    c.paddingLeft = 11;
    c.paddingRight = 11;
    c.resize(168, 110);
    c.primaryAxisSizingMode = "FIXED";
    c.counterAxisSizingMode = "FIXED";
    c.cornerRadius = 12;
    c.fills = [paint(bgVar)];
    c.strokes = [paint(strokeVar)];
    c.strokeWeight = strokeW;
    if (glow) {
      c.effects = [
        {
          type: "DROP_SHADOW",
          color: { r: 0.133, g: 0.773, b: 0.447, a: 0.25 },
          offset: { x: 0, y: 0 },
          radius: 14,
          spread: 2,
          visible: true,
          blendMode: "NORMAL",
        },
      ];
    }

    const top = makeAuto("HORIZONTAL", {
      primaryAxisAlignItems: "SPACE_BETWEEN",
      counterAxisAlignItems: "CENTER",
    });
    const chip = makeAuto("HORIZONTAL", {
      paddingLeft: 6,
      paddingRight: 6,
      paddingTop: 2,
      paddingBottom: 2,
      cornerRadius: 5,
    });
    chip.fills = [solid("#0A0D12", 0.45)];
    chip.appendChild(makeText(chipText, 10, "Bold", chipInk));
    top.appendChild(chip);

    const dot = figma.createEllipse();
    dot.resize(8, 8);
    dot.fills = [paint(dotVar)];
    top.appendChild(dot);

    c.appendChild(top);
    top.layoutSizingHorizontal = "FILL";

    c.appendChild(makeText(titleText, 15, "Bold", vars["text/ink"]));

    const pills = makeAuto("HORIZONTAL", { itemSpacing: 4, counterAxisAlignItems: "CENTER" });
    const gPill = makeAuto("HORIZONTAL", { paddingLeft: 5, paddingRight: 5, paddingTop: 3, paddingBottom: 3, cornerRadius: 5 });
    gPill.fills = [solid("#0A0D12", 0.45)];
    gPill.appendChild(makeText("G:" + guests, 9.5, "Bold", vars["text/muted"]));
    pills.appendChild(gPill);

    if (items) {
      const iPill = makeAuto("HORIZONTAL", { paddingLeft: 5, paddingRight: 5, paddingTop: 3, paddingBottom: 3, cornerRadius: 5 });
      iPill.fills = [solid("#0A0D12", 0.45)];
      iPill.appendChild(makeText(items + " ít", 9.5, "Bold", vars["text/muted"]));
      pills.appendChild(iPill);
    }

    const sPill = makeAuto("HORIZONTAL", { paddingLeft: 6, paddingRight: 6, paddingTop: 3, paddingBottom: 3, cornerRadius: 5 });
    sPill.fills = [paint(pillBg)];
    sPill.appendChild(makeText(pillText, 9.5, "Bold", pillInk));
    pills.appendChild(sPill);
    c.appendChild(pills);
    return c;
  }

  const tableRow = makeAuto("HORIZONTAL", { name: "TableCard Variants", itemSpacing: 16 });
  compBoard.appendChild(tableRow);
  const tAvail = buildTableCard("TableCard/Available", vars["bg/raised"], vars["border/strong"], 1.5, vars["text/subtle"], "Cap. 4", vars["text/muted"], "Mesa 01", "4", null, "Libre", vars["bg/hover"], vars["text/muted"]);
  const tOcc = buildTableCard("TableCard/Occupied", vars["accent/amber-bg"], vars["accent/amber-border"], 1.5, vars["accent/amber"], "#1045", vars["accent/amber"], "Mesa 07", "2", "3", "₡11 400", vars["accent/amber-pill"], vars["accent/amber"]);
  const tRes = buildTableCard("TableCard/Reserved", vars["accent/indigo-bg"], vars["accent/indigo-border"], 1.5, vars["accent/indigo"], "Cap. 4", vars["accent/indigo"], "Mesa 11", "4", null, "Reservada", vars["accent/indigo-bg"], vars["accent/indigo"]);
  const tSel = buildTableCard("TableCard/Selected", vars["accent/green-soft"], vars["accent/green"], 2, vars["accent/green"], "#1042", vars["accent/green"], "Mesa 04", "3", "4", "₡16 700", vars["accent/green-soft"], vars["accent/green"], true);
  [tAvail, tOcc, tRes, tSel].forEach((c) => tableRow.appendChild(c));

  const orderRowComp = figma.createComponent();
  orderRowComp.name = "OrderItemRow";
  orderRowComp.layoutMode = "HORIZONTAL";
  orderRowComp.counterAxisAlignItems = "CENTER";
  orderRowComp.itemSpacing = 10;
  orderRowComp.paddingTop = 10;
  orderRowComp.paddingBottom = 10;
  orderRowComp.resize(376, 58);
  orderRowComp.primaryAxisSizingMode = "FIXED";
  orderRowComp.counterAxisSizingMode = "AUTO";
  orderRowComp.fills = [];
  orderRowComp.strokes = [paint(vars["border/default"])];
  orderRowComp.strokeTopWeight = 0;
  orderRowComp.strokeLeftWeight = 0;
  orderRowComp.strokeRightWeight = 0;
  orderRowComp.strokeBottomWeight = 1;

  const qtyBox = makeAuto("HORIZONTAL", { primaryAxisAlignItems: "CENTER", counterAxisAlignItems: "CENTER", cornerRadius: 7, width: 26, height: 26 });
  qtyBox.primaryAxisSizingMode = "FIXED";
  qtyBox.counterAxisSizingMode = "FIXED";
  qtyBox.fills = [paint(vars["bg/raised"])];
  qtyBox.strokes = [paint(vars["border/strong"])];
  qtyBox.strokeWeight = 1;
  qtyBox.appendChild(makeText("2", 12, "Bold", vars["accent/amber"]));
  orderRowComp.appendChild(qtyBox);

  const thumb = figma.createRectangle();
  thumb.resize(38, 38);
  thumb.cornerRadius = 9;
  thumb.fills = [paint(vars["bg/hover"])];
  orderRowComp.appendChild(thumb);

  const ob = makeAuto("VERTICAL", { itemSpacing: 2 });
  ob.appendChild(makeText("Casado", 13, "SemiBold", vars["text/ink"]));
  ob.appendChild(makeText("₡5 200 c/u", 11.5, "Regular", vars["text/muted"]));
  orderRowComp.appendChild(ob);
  ob.layoutSizingHorizontal = "FILL";
  orderRowComp.appendChild(makeText("₡10 400", 13, "Bold", vars["text/ink"]));
  compBoard.appendChild(orderRowComp);

  const btnRow = makeAuto("HORIZONTAL", { itemSpacing: 14, counterAxisAlignItems: "CENTER" });
  compBoard.appendChild(btnRow);

  const makeBtnComp = (name, label, w, bgVar, strokeVar) => {
    const c = figma.createComponent();
    c.name = name;
    c.layoutMode = "HORIZONTAL";
    c.primaryAxisAlignItems = "CENTER";
    c.counterAxisAlignItems = "CENTER";
    c.resize(w, 44);
    c.primaryAxisSizingMode = "FIXED";
    c.counterAxisSizingMode = "FIXED";
    c.cornerRadius = 10;
    c.fills = [paint(bgVar)];
    if (strokeVar) {
      c.strokes = [paint(strokeVar)];
      c.strokeWeight = 1;
    }
    c.appendChild(makeText(label, 14, "Bold", vars["text/ink"]));
    return c;
  };
  const btnPri = makeBtnComp("Button/Primary", "Cobrar", 180, vars["accent/green-solid"]);
  const btnGhost = makeBtnComp("Button/Ghost", "Dividir", 120, vars["bg/raised"], vars["border/default"]);
  const keyDef = makeBtnComp("KeypadKey/Default", "7", 96, vars["bg/raised"], vars["border/default"]);
  const keyClr = makeBtnComp("KeypadKey/Clear", "C", 96, vars["accent/amber-clear"]);
  [btnPri, btnGhost, keyDef, keyClr].forEach((b) => btnRow.appendChild(b));

  // Helper to instantiate text override quickly
  const replaceTexts = (inst, map) => {
    for (const node of inst.findAll((n) => n.type === "TEXT")) {
      if (map[node.characters] !== undefined) node.characters = map[node.characters];
    }
  };

  // ── 3. Screen 1: Floor Plan + Active Order Rail (1440×900) ────────────────
  const s1 = figma.createFrame();
  s1.name = "01 · Plano de mesas + Comanda";
  s1.resize(1440, 900);
  s1.x = 0;
  s1.y = 480;
  s1.fills = [paint(vars["bg/paper"])];
  s1.layoutMode = "HORIZONTAL";
  s1.primaryAxisSizingMode = "FIXED";
  s1.counterAxisSizingMode = "FIXED";
  page.appendChild(s1);

  // Sidebar
  const side = makeAuto("VERTICAL", {
    name: "Sidebar",
    width: 88,
    height: 900,
    paddingTop: 18,
    paddingBottom: 18,
    paddingLeft: 8,
    paddingRight: 8,
    itemSpacing: 8,
    counterAxisAlignItems: "CENTER",
  });
  side.primaryAxisSizingMode = "FIXED";
  side.counterAxisSizingMode = "FIXED";
  side.fills = [paint(vars["bg/sidebar"])];
  side.strokes = [paint(vars["border/default"])];
  side.strokeRightWeight = 1;
  side.strokeLeftWeight = 0;
  side.strokeTopWeight = 0;
  side.strokeBottomWeight = 0;
  side.appendChild(makeText("RT", 18, "Bold", vars["accent/green"]));
  for (const [lbl, active] of [
    ["Pedidos", false],
    ["Mesas", true],
    ["Factura", false],
    ["Platos", false],
    ["Menú", false],
    ["Reportes", false],
  ]) {
    const nav = makeAuto("VERTICAL", {
      width: 72,
      height: 52,
      cornerRadius: 10,
      primaryAxisAlignItems: "CENTER",
      counterAxisAlignItems: "CENTER",
    });
    nav.primaryAxisSizingMode = "FIXED";
    nav.counterAxisSizingMode = "FIXED";
    if (active) {
      nav.fills = [paint(vars["accent/green-soft"])];
      nav.strokes = [paint(vars["accent/green"])];
      nav.strokeLeftWeight = 3;
      nav.strokeRightWeight = 0;
      nav.strokeTopWeight = 0;
      nav.strokeBottomWeight = 0;
    }
    nav.appendChild(
      makeText(lbl, 11, active ? "Bold" : "Medium", active ? vars["accent/green"] : vars["text/muted"])
    );
    side.appendChild(nav);
  }
  s1.appendChild(side);

  // Right Workspace Column
  const ws = makeAuto("VERTICAL", { name: "Workspace" });
  s1.appendChild(ws);
  ws.layoutSizingHorizontal = "FILL";
  ws.layoutSizingVertical = "FILL";

  // Top Header
  const hdr = makeAuto("HORIZONTAL", {
    name: "Header",
    height: 64,
    paddingLeft: 24,
    paddingRight: 24,
    primaryAxisAlignItems: "SPACE_BETWEEN",
    counterAxisAlignItems: "CENTER",
  });
  hdr.fills = [paint(vars["bg/surface"])];
  hdr.strokes = [paint(vars["border/default"])];
  hdr.strokeBottomWeight = 1;
  hdr.strokeTopWeight = 0;
  hdr.strokeLeftWeight = 0;
  hdr.strokeRightWeight = 0;
  const hLeft = makeAuto("HORIZONTAL", { itemSpacing: 16, counterAxisAlignItems: "CENTER" });
  hLeft.appendChild(makeText("RestTEC POS", 17, "Bold", vars["text/ink"]));
  const sitePill = makeAuto("HORIZONTAL", { paddingLeft: 12, paddingRight: 12, paddingTop: 6, paddingBottom: 6, cornerRadius: 9 });
  sitePill.fills = [paint(vars["bg/raised"])];
  sitePill.strokes = [paint(vars["border/default"])];
  sitePill.strokeWeight = 1;
  sitePill.appendChild(makeText("La Casona  ▾", 13, "SemiBold", vars["text/ink"]));
  hLeft.appendChild(sitePill);
  hdr.appendChild(hLeft);

  const hRight = makeAuto("HORIZONTAL", { itemSpacing: 16, counterAxisAlignItems: "CENTER" });
  hRight.appendChild(makeText("Viernes 25 dic · 17:25", 13, "Medium", vars["text/muted"]));
  hRight.appendChild(makeText("Sofía Vargas · Gerencia", 13, "SemiBold", vars["text/ink"]));
  hdr.appendChild(hRight);
  ws.appendChild(hdr);
  hdr.layoutSizingHorizontal = "FILL";

  // Split Content (Floor + Rail)
  const splitArea = makeAuto("HORIZONTAL", { name: "SplitFloor" });
  ws.appendChild(splitArea);
  splitArea.layoutSizingHorizontal = "FILL";
  splitArea.layoutSizingVertical = "FILL";

  const room = makeAuto("VERTICAL", {
    name: "FloorCanvas",
    paddingTop: 22,
    paddingBottom: 18,
    paddingLeft: 24,
    paddingRight: 24,
    itemSpacing: 14,
  });
  splitArea.appendChild(room);
  room.layoutSizingHorizontal = "FILL";
  room.layoutSizingVertical = "FILL";

  const rHead = makeAuto("HORIZONTAL", { primaryAxisAlignItems: "SPACE_BETWEEN", counterAxisAlignItems: "CENTER" });
  const rTitles = makeAuto("VERTICAL", { itemSpacing: 2 });
  rTitles.appendChild(makeText("Plano de mesas", 24, "Bold", vars["text/ink"]));
  rTitles.appendChild(makeText("La Casona · Control de salón y comandas en vivo", 12, "Regular", vars["text/subtle"]));
  rHead.appendChild(rTitles);
  const sBox = makeAuto("HORIZONTAL", { width: 250, height: 38, paddingLeft: 12, paddingRight: 12, cornerRadius: 9, counterAxisAlignItems: "CENTER" });
  sBox.primaryAxisSizingMode = "FIXED";
  sBox.counterAxisSizingMode = "FIXED";
  sBox.fills = [paint(vars["bg/raised"])];
  sBox.strokes = [paint(vars["border/default"])];
  sBox.strokeWeight = 1;
  sBox.appendChild(makeText("Buscar mesa o pedido", 12.5, "Regular", vars["text/subtle"]));
  rHead.appendChild(sBox);
  room.appendChild(rHead);
  rHead.layoutSizingHorizontal = "FILL";

  const tools = makeAuto("HORIZONTAL", { primaryAxisAlignItems: "SPACE_BETWEEN", counterAxisAlignItems: "CENTER" });
  const zRow = makeAuto("HORIZONTAL", { itemSpacing: 8 });
  for (const [z, act, b] of [["Salón principal", true, "9"], ["Terraza", false, null]]) {
    const zb = makeAuto("HORIZONTAL", { itemSpacing: 7, paddingLeft: 12, paddingRight: 12, paddingTop: 7, paddingBottom: 7, cornerRadius: 9, counterAxisAlignItems: "CENTER" });
    zb.fills = [paint(act ? vars["accent/green-soft"] : vars["bg/surface"])];
    zb.strokes = [paint(act ? vars["accent/green"] : vars["border/default"])];
    zb.strokeWeight = 1;
    zb.appendChild(makeText(z, 12.5, "SemiBold", act ? vars["accent/green"] : vars["text/muted"]));
    if (b) {
      const bd = makeAuto("HORIZONTAL", { paddingLeft: 6, paddingRight: 6, paddingTop: 1, paddingBottom: 1, cornerRadius: 99 });
      bd.fills = [paint(vars["accent/amber"])];
      bd.appendChild(makeText(b, 10, "Bold", vars["bg/paper"]));
      zb.appendChild(bd);
    }
    zRow.appendChild(zb);
  }
  tools.appendChild(zRow);

  const fBar = makeAuto("HORIZONTAL", { itemSpacing: 4, paddingLeft: 4, paddingRight: 4, paddingTop: 3, paddingBottom: 3, cornerRadius: 10 });
  fBar.fills = [paint(vars["bg/surface"])];
  fBar.strokes = [paint(vars["border/default"])];
  fBar.strokeWeight = 1;
  for (const [f, act] of [["Todas 12", true], ["Libres 2", false], ["Ocupadas 9", false], ["Reservadas 1", false]]) {
    const fb = makeAuto("HORIZONTAL", { paddingLeft: 10, paddingRight: 10, paddingTop: 6, paddingBottom: 6, cornerRadius: 7 });
    if (act) fb.fills = [paint(vars["bg/hover"])];
    fb.appendChild(makeText(f, 12, "SemiBold", act ? vars["text/ink"] : vars["text/muted"]));
    fBar.appendChild(fb);
  }
  tools.appendChild(fBar);
  room.appendChild(tools);
  tools.layoutSizingHorizontal = "FILL";

  // Floor Grid Blueprint
  const bp = makeAuto("VERTICAL", {
    name: "Blueprint",
    paddingTop: 36,
    paddingBottom: 36,
    paddingLeft: 32,
    paddingRight: 32,
    itemSpacing: 40,
    cornerRadius: 14,
  });
  bp.fills = [paint(vars["bg/sidebar"])];
  bp.strokes = [paint(vars["border/default"])];
  bp.strokeWeight = 1;
  room.appendChild(bp);
  bp.layoutSizingHorizontal = "FILL";
  bp.layoutSizingVertical = "FILL";

  const makeFloorRow = (cards) => {
    const row = makeAuto("HORIZONTAL", { primaryAxisAlignItems: "SPACE_BETWEEN" });
    for (const [comp, map] of cards) {
      const inst = comp.createInstance();
      replaceTexts(inst, map);
      row.appendChild(inst);
    }
    bp.appendChild(row);
    row.layoutSizingHorizontal = "FILL";
  };
  makeFloorRow([
    [tOcc, { "#1045": "#1049", "Mesa 07": "Mesa 01", "₡11 400": "₡5 000" }],
    [tOcc, { "#1045": "#1045", "Mesa 07": "Mesa 02", "₡11 400": "₡6 400" }],
    [tAvail, { "Mesa 01": "Mesa 03", "Cap. 4": "Cap. 6" }],
    [tSel, {}],
  ]);
  makeFloorRow([
    [tOcc, { "#1045": "#1047", "Mesa 07": "Mesa 05", "₡11 400": "₡7 200" }],
    [tOcc, { "#1045": "#1050", "Mesa 07": "Mesa 06", "₡11 400": "₡16 600" }],
    [tOcc, { "#1045": "#1043", "Mesa 07": "Mesa 07", "₡11 400": "₡10 400" }],
    [tOcc, { "#1045": "#1046", "Mesa 07": "Mesa 08", "₡11 400": "₡13 300" }],
  ]);
  makeFloorRow([
    [tAvail, { "Mesa 01": "Mesa 09" }],
    [tOcc, { "#1045": "#1048", "Mesa 07": "Mesa 10", "₡11 400": "₡6 300" }],
    [tRes, {}],
    [tOcc, { "#1045": "#1044", "Mesa 07": "Mesa 12", "₡11 400": "₡14 600" }],
  ]);

  // Footer
  const mf = makeAuto("HORIZONTAL", { primaryAxisAlignItems: "SPACE_BETWEEN", counterAxisAlignItems: "CENTER" });
  mf.appendChild(makeText("● 2 libres    ● 9 ocupadas    ● 1 reservada", 12, "Medium", vars["text/muted"]));
  mf.appendChild(makeText("−   100%   +   ⤢", 12.5, "Bold", vars["text/ink"]));
  room.appendChild(mf);
  mf.layoutSizingHorizontal = "FILL";

  // Right Order Rail
  const rail = makeAuto("VERTICAL", {
    name: "OrderRail",
    width: 420,
    paddingTop: 22,
    paddingBottom: 22,
    paddingLeft: 22,
    paddingRight: 22,
    itemSpacing: 14,
  });
  rail.primaryAxisSizingMode = "FIXED";
  rail.fills = [paint(vars["bg/surface"])];
  rail.strokes = [paint(vars["border/default"])];
  rail.strokeLeftWeight = 1;
  rail.strokeRightWeight = 0;
  rail.strokeTopWeight = 0;
  rail.strokeBottomWeight = 0;
  splitArea.appendChild(rail);
  rail.layoutSizingVertical = "FILL";

  const th = makeAuto("HORIZONTAL", { primaryAxisAlignItems: "SPACE_BETWEEN", counterAxisAlignItems: "CENTER" });
  th.appendChild(makeText("Mesa 04", 22, "Bold", vars["text/ink"]));
  const stPill = makeAuto("HORIZONTAL", { paddingLeft: 10, paddingRight: 10, paddingTop: 4, paddingBottom: 4, cornerRadius: 99 });
  stPill.fills = [paint(vars["accent/green-soft"])];
  stPill.strokes = [paint(vars["accent/green"])];
  stPill.strokeWeight = 1;
  stPill.appendChild(makeText("● Listo", 11.5, "Bold", vars["accent/green"]));
  th.appendChild(stPill);
  rail.appendChild(th);
  th.layoutSizingHorizontal = "FILL";

  rail.appendChild(makeText("#1042  ·  3 personas  ·  26 min", 12.5, "Medium", vars["text/muted"]));

  const timerBar = makeAuto("HORIZONTAL", {
    primaryAxisAlignItems: "SPACE_BETWEEN",
    counterAxisAlignItems: "CENTER",
    paddingTop: 7,
    paddingBottom: 7,
    paddingLeft: 10,
    paddingRight: 10,
    cornerRadius: 9,
  });
  timerBar.fills = [paint(vars["accent/green-soft"])];
  timerBar.strokes = [paint(vars["accent/green"])];
  timerBar.strokeWeight = 1;
  timerBar.appendChild(makeText("Sale en 08:45", 12, "Bold", vars["accent/green"]));
  timerBar.appendChild(makeText("Est. 17:48", 11, "Medium", vars["accent/green"]));
  rail.appendChild(timerBar);
  timerBar.layoutSizingHorizontal = "FILL";

  const owner = makeAuto("HORIZONTAL", { primaryAxisAlignItems: "SPACE_BETWEEN", counterAxisAlignItems: "CENTER", paddingTop: 10, paddingBottom: 10, paddingLeft: 12, paddingRight: 12, cornerRadius: 10 });
  owner.fills = [paint(vars["bg/raised"])];
  owner.strokes = [paint(vars["border/default"])];
  owner.strokeWeight = 1;
  const ov = makeAuto("VERTICAL", { itemSpacing: 1 });
  ov.appendChild(makeText("Valeria Rojas", 13, "SemiBold", vars["text/ink"]));
  ov.appendChild(makeText("88880004", 11.5, "Regular", vars["text/subtle"]));
  owner.appendChild(ov);
  owner.appendChild(makeText("16:59", 11.5, "Bold", vars["text/muted"]));
  rail.appendChild(owner);
  owner.layoutSizingHorizontal = "FILL";

  rail.appendChild(makeText("CANT.    PRODUCTO (4)                                      TOTAL", 10.5, "Bold", vars["text/subtle"]));

  const list = makeAuto("VERTICAL", { name: "Lines" });
  for (const map of [
    {},
    { "2": "1", "Casado": "Arroz con pollo", "₡5 200 c/u": "₡4 500 c/u", "₡10 400": "₡4 500" },
    { "2": "1", "Casado": "Flan de caramelo", "₡5 200 c/u": "₡1 800 c/u", "₡10 400": "₡1 800" },
  ]) {
    const li = orderRowComp.createInstance();
    replaceTexts(li, map);
    list.appendChild(li);
    li.layoutSizingHorizontal = "FILL";
  }
  rail.appendChild(list);
  list.layoutSizingHorizontal = "FILL";
  list.layoutSizingVertical = "FILL";

  rail.appendChild(makeText("Chef: Diego Mora   ·   Ver pedido ↗", 12.5, "Medium", vars["text/muted"]));

  const totRow = makeAuto("HORIZONTAL", { primaryAxisAlignItems: "SPACE_BETWEEN", counterAxisAlignItems: "CENTER" });
  totRow.appendChild(makeText("Total pendiente", 14, "Medium", vars["text/muted"]));
  totRow.appendChild(makeText("₡16 700", 24, "Bold", vars["text/ink"]));
  rail.appendChild(totRow);
  totRow.layoutSizingHorizontal = "FILL";

  const actRow = makeAuto("HORIZONTAL", { itemSpacing: 10 });
  const bg = btnGhost.createInstance();
  const bpBtn = btnPri.createInstance();
  actRow.appendChild(bg);
  actRow.appendChild(bpBtn);
  bpBtn.layoutSizingHorizontal = "FILL";
  rail.appendChild(actRow);
  actRow.layoutSizingHorizontal = "FILL";

  // ── 4. Screen 2: Dividir Cuenta (1080×760) ────────────────────────────────
  const s2 = makeAuto("VERTICAL", {
    name: "02 · Dividir cuenta",
    width: 1080,
    paddingTop: 26,
    paddingBottom: 26,
    paddingLeft: 26,
    paddingRight: 26,
    itemSpacing: 16,
    cornerRadius: 16,
  });
  s2.primaryAxisSizingMode = "AUTO";
  s2.counterAxisSizingMode = "FIXED";
  s2.x = 1520;
  s2.y = 480;
  s2.fills = [solid("#12161E")];
  s2.strokes = [paint(vars["border/strong"])];
  s2.strokeWeight = 1;
  page.appendChild(s2);

  s2.appendChild(makeText("Dividir cuenta", 22, "Bold", vars["text/ink"]));
  s2.appendChild(makeText("La Casona · Mesa 04 · Pedido #1042 · 3 comensales", 12.5, "Regular", vars["text/muted"]));

  const cols2 = makeAuto("HORIZONTAL", { itemSpacing: 14 });
  s2.appendChild(cols2);
  cols2.layoutSizingHorizontal = "FILL";

  const makeSplitCol = (title, count, action, selected, rows, totalStr) => {
    const cc = makeAuto("VERTICAL", {
      paddingTop: 16,
      paddingBottom: 16,
      paddingLeft: 16,
      paddingRight: 16,
      itemSpacing: 10,
      cornerRadius: 12,
    });
    cc.fills = [paint(vars["bg/surface"])];
    cc.strokes = [paint(selected ? vars["accent/green"] : vars["border/default"])];
    cc.strokeWeight = 1;
    const ch = makeAuto("HORIZONTAL", { primaryAxisAlignItems: "SPACE_BETWEEN" });
    ch.appendChild(makeText(`${title}  (${count})`, 15, "Bold", vars["text/ink"]));
    ch.appendChild(makeText(action, 12.5, "SemiBold", vars["accent/green"]));
    cc.appendChild(ch);
    ch.layoutSizingHorizontal = "FILL";
    for (const [nm, sub, q, pr] of rows) {
      const r = makeAuto("HORIZONTAL", { primaryAxisAlignItems: "SPACE_BETWEEN", counterAxisAlignItems: "CENTER", paddingTop: 10, paddingBottom: 10 });
      r.strokes = [paint(vars["border/default"])];
      r.strokeBottomWeight = 1;
      r.strokeTopWeight = 0;
      r.strokeLeftWeight = 0;
      r.strokeRightWeight = 0;
      const d = makeAuto("VERTICAL", { itemSpacing: 2 });
      d.appendChild(makeText(nm, 13, "SemiBold", vars["text/ink"]));
      d.appendChild(makeText(sub, 11, "Regular", vars["text/subtle"]));
      r.appendChild(d);
      r.appendChild(makeText(`${q}   ${pr}`, 12.5, "Bold", selected ? vars["accent/green"] : vars["text/ink"]));
      cc.appendChild(r);
      r.layoutSizingHorizontal = "FILL";
    }
    const tot = makeAuto("HORIZONTAL", { primaryAxisAlignItems: "SPACE_BETWEEN", paddingTop: 10 });
    tot.appendChild(makeText(selected ? "Total a cobrar" : "Saldo pendiente", 13.5, "SemiBold", vars["text/ink"]));
    tot.appendChild(makeText(totalStr, 20, "Bold", selected ? vars["accent/green"] : vars["text/ink"]));
    cc.appendChild(tot);
    tot.layoutSizingHorizontal = "FILL";
    cols2.appendChild(cc);
    cc.layoutSizingHorizontal = "FILL";
  };

  makeSplitCol("Por asignar", "1", "Pasar todo", false, [["Casado", "Arroz · frijoles · plátano", "1.00", "₡5 200"]], "₡5 200");
  makeSplitCol("Esta factura", "3", "Devolver todo", true, [
    ["Casado", "Arroz · frijoles · plátano", "1.00", "₡5 200"],
    ["Arroz con pollo", "Arroz · pollo · vegetales", "1.00", "₡4 500"],
    ["Flan de caramelo", "Leche · azúcar · huevo", "1.00", "₡1 800"],
  ], "₡11 500");

  const s2Act = makeAuto("HORIZONTAL", { primaryAxisAlignItems: "SPACE_BETWEEN" });
  const cancelBtn = btnGhost.createInstance();
  replaceTexts(cancelBtn, { Dividir: "Cancelar" });
  const nextBtn = btnPri.createInstance();
  replaceTexts(nextBtn, { Cobrar: "Continuar al cobro →" });
  nextBtn.resize(220, 44);
  s2Act.appendChild(cancelBtn);
  s2Act.appendChild(nextBtn);
  s2.appendChild(s2Act);
  s2Act.layoutSizingHorizontal = "FILL";

  // ── 5. Screen 3: 3-Column Checkout + Confirmation ─────────────────────────
  const s3 = makeAuto("VERTICAL", {
    name: "03 · Facturación 3 columnas",
    width: 1180,
    paddingTop: 24,
    paddingBottom: 24,
    paddingLeft: 24,
    paddingRight: 24,
    itemSpacing: 16,
    cornerRadius: 16,
  });
  s3.x = 0;
  s3.y = 1460;
  s3.fills = [solid("#12161E")];
  s3.strokes = [paint(vars["border/strong"])];
  s3.strokeWeight = 1;
  page.appendChild(s3);

  s3.appendChild(makeText("Facturación y cobro", 22, "Bold", vars["text/ink"]));
  s3.appendChild(makeText("La Casona · Mesa 04 · Pedido #1042 · 3 comensales", 12.5, "Regular", vars["text/muted"]));

  const liveBar = makeAuto("HORIZONTAL", {
    primaryAxisAlignItems: "SPACE_BETWEEN",
    counterAxisAlignItems: "CENTER",
    paddingTop: 8,
    paddingBottom: 8,
    paddingLeft: 12,
    paddingRight: 12,
    cornerRadius: 10,
  });
  liveBar.fills = [paint(vars["bg/surface"])];
  liveBar.strokes = [paint(vars["border/default"])];
  liveBar.strokeWeight = 1;
  liveBar.appendChild(makeText("● Facturando en vivo 00:24   |   Mesa abierta 26:12", 12, "Bold", vars["text/ink"]));
  liveBar.appendChild(makeText("Sale en 08:45", 11.5, "Bold", vars["accent/green"]));
  s3.appendChild(liveBar);
  liveBar.layoutSizingHorizontal = "FILL";

  const grid3 = makeAuto("HORIZONTAL", { itemSpacing: 14 });
  s3.appendChild(grid3);
  grid3.layoutSizingHorizontal = "FILL";

  const makeCard3 = (title, items) => {
    const c = makeAuto("VERTICAL", {
      paddingTop: 16, paddingBottom: 16, paddingLeft: 16, paddingRight: 16,
      itemSpacing: 10, cornerRadius: 12,
    });
    c.fills = [paint(vars["bg/surface"])];
    c.strokes = [paint(vars["border/default"])];
    c.strokeWeight = 1;
    c.appendChild(makeText(title, 13, "Bold", vars["accent/amber"]));
    for (const [k, v, valColor] of items) {
      const box = makeAuto("VERTICAL", { paddingTop: 9, paddingBottom: 9, paddingLeft: 11, paddingRight: 11, cornerRadius: 9, itemSpacing: 2 });
      box.fills = [paint(vars["bg/raised"])];
      box.strokes = [paint(vars["border/default"])];
      box.strokeWeight = 1;
      box.appendChild(makeText(k, 11, "Medium", vars["text/subtle"]));
      box.appendChild(makeText(v, 13, "SemiBold", valColor ?? vars["text/ink"]));
      c.appendChild(box);
      box.layoutSizingHorizontal = "FILL";
    }
    grid3.appendChild(c);
    c.layoutSizingHorizontal = "FILL";
    return c;
  };

  makeCard3("DOCUMENTO ELECTRÓNICO", [
    ["Tipo de documento", "MH · Tiquete Electrónico"],
    ["Actividad económica", "MH · 552004 Servicio de restaurante"],
    ["Fecha de facturación", "25/12/2026"],
    ["Correo", "cliente@resttec.test", vars["accent/green"]],
  ]);
  makeCard3("CLIENTE Y MÉTODO DE PAGO", [
    ["Cliente", "Valeria Rojas · 88880004"],
    ["Método seleccionado", "Efectivo   |   Tarjeta   |   SINPE", vars["accent/green"]],
    ["Subtotal (IVA 13% incl.)", "₡10 177"],
    ["Total a pagar", "₡11 500  ($22.55)", vars["accent/green"]],
  ]);

  const padCard = makeAuto("VERTICAL", {
    paddingTop: 16, paddingBottom: 16, paddingLeft: 16, paddingRight: 16,
    itemSpacing: 10, cornerRadius: 12,
  });
  padCard.fills = [paint(vars["bg/surface"])];
  padCard.strokes = [paint(vars["border/default"])];
  padCard.strokeWeight = 1;
  const dt = makeAuto("HORIZONTAL", { primaryAxisAlignItems: "SPACE_BETWEEN", counterAxisAlignItems: "CENTER", paddingTop: 10, paddingBottom: 10, paddingLeft: 14, paddingRight: 14, cornerRadius: 10 });
  dt.fills = [paint(vars["bg/raised"])];
  dt.strokes = [paint(vars["border/strong"])];
  dt.strokeWeight = 1;
  dt.appendChild(makeText("TOTAL", 12, "Bold", vars["text/muted"]));
  dt.appendChild(makeText("₡11 500   ($22.55)", 20, "Bold", vars["accent/green"]));
  padCard.appendChild(dt);
  dt.layoutSizingHorizontal = "FILL";

  for (const row of [["7", "8", "9"], ["4", "5", "6"], ["1", "2", "3"], ["C", "0", "00"]]) {
    const kr = makeAuto("HORIZONTAL", { itemSpacing: 6 });
    for (const ch of row) {
      const ki = (ch === "C" ? keyClr : keyDef).createInstance();
      replaceTexts(ki, { 7: ch, C: ch });
      kr.appendChild(ki);
      ki.layoutSizingHorizontal = "FILL";
    }
    padCard.appendChild(kr);
    kr.layoutSizingHorizontal = "FILL";
  }
  const chg = makeAuto("HORIZONTAL", { primaryAxisAlignItems: "SPACE_BETWEEN", paddingTop: 10, paddingBottom: 10, paddingLeft: 12, paddingRight: 12, cornerRadius: 10 });
  chg.fills = [paint(vars["accent/green-soft"])];
  chg.strokes = [paint(vars["accent/green"])];
  chg.strokeWeight = 1;
  chg.appendChild(makeText("Cambio ($6.86)", 13, "SemiBold", vars["accent/green"]));
  chg.appendChild(makeText("₡3 500", 20, "Bold", vars["accent/green"]));
  padCard.appendChild(chg);
  chg.layoutSizingHorizontal = "FILL";
  grid3.appendChild(padCard);
  padCard.layoutSizingHorizontal = "FILL";

  // Confirmation card beside checkout
  const conf = makeAuto("VERTICAL", {
    name: "04 · Información de pago",
    width: 440,
    paddingTop: 28, paddingBottom: 28, paddingLeft: 28, paddingRight: 28,
    itemSpacing: 14, cornerRadius: 16, counterAxisAlignItems: "CENTER",
  });
  conf.x = 1240;
  conf.y = 1460;
  conf.fills = [solid("#141821")];
  conf.strokes = [paint(vars["border/strong"])];
  conf.strokeWeight = 1;
  page.appendChild(conf);
  conf.appendChild(makeText("Información de pago", 20, "Bold", vars["text/ink"]));
  conf.appendChild(makeText("Efectivo · Tiquete Electrónico", 12, "Medium", vars["text/muted"]));
  conf.appendChild(makeText("₡11 500", 34, "Bold", vars["text/ink"]));
  conf.appendChild(makeText("$22.55", 14, "Bold", vars["accent/green"]));
  for (const [k, v, cVar] of [["Dinero recibido", "₡15 000", vars["text/ink"]], ["Cambio", "₡3 500", vars["accent/green"]], ["Saldo pendiente", "₡5 200", vars["text/ink"]]]) {
    const r = makeAuto("HORIZONTAL", { primaryAxisAlignItems: "SPACE_BETWEEN", paddingTop: 11, paddingBottom: 11, paddingLeft: 14, paddingRight: 14, cornerRadius: 9 });
    r.fills = [paint(vars["bg/surface"])];
    r.strokes = [paint(vars["border/default"])];
    r.strokeWeight = 1;
    r.appendChild(makeText(k, 13, "Medium", vars["text/muted"]));
    r.appendChild(makeText(v, 15, "Bold", cVar));
    conf.appendChild(r);
    r.layoutSizingHorizontal = "FILL";
  }
  const cBtn = btnPri.createInstance();
  replaceTexts(cBtn, { Cobrar: "Confirmar pago" });
  conf.appendChild(cBtn);
  cBtn.layoutSizingHorizontal = "FILL";

  figma.viewport.scrollAndZoomIntoView([compBoard, s1, s2, s3, conf]);
  figma.notify("RestTEC POS Executive Dark UI generado correctamente.");
})();

/* Intérprete acotado de AWK. Analiza el programa, sin eval ni Function. */
(() => {
  'use strict';
  function analizar(texto) {
    const tokens = [];
    let i = 0, anterior = '';
    while (i < texto.length) {
      const c = texto[i];
      if (c === '#') { while (i < texto.length && texto[i] !== '\n') i++; continue; }
      if (/\s/.test(c)) { if (c === '\n' && anterior !== ';') tokens.push({tipo:';'}); i++; continue; }
      if (c === '"') {
        const m = /^"((?:\\.|[^"\\])*)"/.exec(texto.slice(i));
        if (!m) throw new Error('cadena sin cerrar');
        tokens.push({tipo:'valor',valor:cadenaFiltro(m[1])}); i += m[0].length; anterior='valor'; continue;
      }
      if (c === '/' && (!anterior || ['{','}','(', '~','!~','&&','||',';',',','!'].includes(anterior))) {
        const p = leerDelimitado(texto,i+1,'/');
        tokens.push({tipo:'regex',valor:regexPosix(p.texto,true,false)}); i=p.fin; anterior='regex'; continue;
      }
      const numero = /^(?:\d+(?:\.\d*)?|\.\d+)/.exec(texto.slice(i));
      if (numero) { tokens.push({tipo:'valor',valor:Number(numero[0])}); i+=numero[0].length; anterior='valor'; continue; }
      const nombre = /^[A-Za-z_][A-Za-z_0-9]*/.exec(texto.slice(i));
      if (nombre) { tokens.push({tipo:'nombre',valor:nombre[0]}); i+=nombre[0].length; anterior=nombre[0]; continue; }
      const op = /^(?:\+\+|--|\+=|-=|\*=|\/=|==|!=|>=|<=|!~|&&|\|\||[{}()[\],;$+*\/%<>=!~?:-])/.exec(texto.slice(i));
      if (!op) throw new Error('símbolo no soportado: ' + c);
      tokens.push({tipo:op[0]}); i+=op[0].length; anterior=op[0];
    }
    tokens.push({tipo:'fin'});
    let pos=0;
    const es = t => tokens[pos].tipo === t;
    const tomar = t => { if (!es(t)) throw new Error('se esperaba ' + t + ', encontrado ' + tokens[pos].tipo); return tokens[pos++]; };
    const saltar = () => { while (es(';')) pos++; };
    const precedencia = {'||':1,'&&':2,'==':3,'!=':3,'<':3,'>':3,'<=':3,'>=':3,'~':3,'!~':3,'concat':4,'+':5,'-':5,'*':6,'/':6,'%':6};
    function expresion(minimo=0) {
      let nodo;
      if (es('!') || es('-') || es('+')) { const op=tokens[pos++].tipo; nodo={tipo:'unario',op,valor:expresion(7)}; }
      else if (es('$')) { pos++; nodo={tipo:'campo',indice:expresion(7)}; }
      else if (es('(')) { pos++; nodo=expresion(); tomar(')'); }
      else if (es('valor') || es('regex')) nodo=tokens[pos++];
      else if (es('nombre')) {
        const nombre=tokens[pos++].valor;
        nodo={tipo:'variable',nombre};
        if (es('(')) {
          pos++; const args=[];
          if (!es(')')) { do { if (args.length) tomar(','); args.push(expresion()); } while (es(',')); }
          tomar(')'); nodo={tipo:'llamada',nombre,args};
        } else if (es('[')) { pos++; nodo={tipo:'indice',nombre,indice:expresion()}; tomar(']'); }
      } else throw new Error('expresión incompleta cerca de ' + tokens[pos].tipo);
      if (es('++') || es('--')) nodo={tipo:'incremento',destino:nodo,delta:tokens[pos++].tipo === '++' ? 1 : -1};
      while (true) {
        let op=tokens[pos].tipo;
        const concat = ['valor','nombre','$','('].includes(op) && !['print','printf','next','exit','if','else','for','in'].includes(tokens[pos].valor);
        if (concat) op='concat';
        const prioridad=precedencia[op];
        if (!prioridad || prioridad < minimo) break;
        if (!concat) pos++;
        nodo={tipo:'binario',op,izquierda:nodo,derecha:expresion(prioridad+1)};
      }
      return nodo;
    }
    function sentencia() {
      if (es('{')) return bloque();
      const palabra=tokens[pos].valor;
      if (palabra === 'if') {
        pos++; tomar('('); const condicion=expresion(); tomar(')'); const si=sentencia();
        const despuesSi=pos;
        saltar(); let no=null;
        if (tokens[pos].valor === 'else') { pos++; no=sentencia(); }
        else pos=despuesSi;
        return {tipo:'if',condicion,si,no};
      }
      if (palabra === 'for') {
        pos++; tomar('('); const variable=tomar('nombre').valor;
        if (tomar('nombre').valor !== 'in') throw new Error('usa for (clave in array)');
        const array=tomar('nombre').valor; tomar(')'); return {tipo:'for',variable,array,cuerpo:sentencia()};
      }
      if (palabra === 'next' || palabra === 'exit') { pos++; return {tipo:palabra}; }
      if (palabra === 'print' || palabra === 'printf') {
        pos++; const args=[];
        const parentesis=palabra==='printf' && es('(');
        if(parentesis) pos++;
        if (!es(';') && !es('}') && !es(')')) { do { if (args.length) tomar(','); args.push(expresion()); } while (es(',')); }
        if(parentesis) tomar(')');
        return {tipo:palabra,args};
      }
      const destino=expresion();
      if (['=','+=','-=','*=','/='].includes(tokens[pos].tipo)) return {tipo:'asignacion',destino,op:tokens[pos++].tipo,valor:expresion()};
      return {tipo:'expresion',valor:destino};
    }
    function bloque() {
      tomar('{'); const sentencias=[]; saltar();
      while (!es('}')) {
        sentencias.push(sentencia());
        if (!es('}') && !es(';') && tokens[pos].valor !== 'else') throw new Error('falta ; entre acciones');
        saltar();
      }
      tomar('}'); return {tipo:'bloque',sentencias};
    }
    const reglas=[]; saltar();
    while (!es('fin')) {
      let fase='registro',condicion=null;
      if (['BEGIN','END'].includes(tokens[pos].valor)) fase=tokens[pos++].valor;
      else if (!es('{')) condicion=expresion();
      const accion=es('{') ? bloque() : {tipo:'print',args:[]};
      reglas.push({fase,condicion,accion}); saltar();
    }
    return reglas;
  }

  function ejecutar(e,args,stdin) {
    let separador=' ', programa=null;
    const variables={}, archivos=[], scripts=[];
    for (let i=0; i<args.length; i++) {
      const a=args[i];
      if (programa !== null) { archivos.push(a); continue; }
      if (a === '--') { programa=scripts.length ? scripts.join('\n') : args[++i]; continue; }
      if (/^-[Fvf]/.test(a)) {
        const valor=a.slice(2) || args[++i];
        if (valor == null) throw new Error('falta argumento después de ' + a);
        if (a[1] === 'F') separador=cadenaFiltro(valor);
        else if (a[1] === 'f') scripts.push(...fuentesFiltro(e,[valor],stdin).map(f=>f.texto));
        else {
          const m=/^([A-Za-z_]\w*)=([\s\S]*)$/.exec(valor);
          if (!m) throw new Error('-v necesita nombre=valor');
          variables[m[1]]=cadenaFiltro(m[2]);
        }
      } else if (a.startsWith('-')) throw new Error('opción no soportada: ' + a);
      else if (scripts.length) { programa=scripts.join('\n'); archivos.push(a); }
      else programa=a;
    }
    programa ??= scripts.length ? scripts.join('\n') : null;
    if (programa == null) throw new Error('falta el programa');
    const reglas=analizar(programa);
    const vars={FS:separador,OFS:' ',ORS:'\n',NR:0,FNR:0,NF:0,FILENAME:'',...variables};
    const arrays=new Map();
    let linea='',campos=[],out='',control='',pasos=0;
    const numero=x=>Number(x)||0;
    const verdad=x=>typeof x==='number' ? x!==0 : String(x)!=='' && String(x)!=='0';
    const regex=x=>x instanceof RegExp ? x : regexPosix(String(x),true,false);
    const leerArray=nombre=>{ if (!arrays.has(nombre)) arrays.set(nombre,new Map()); return arrays.get(nombre); };
    function asignar(nodo,valor) {
      if (nodo.tipo==='variable') vars[nodo.nombre]=valor;
      else if (nodo.tipo==='indice') leerArray(nodo.nombre).set(String(evaluar(nodo.indice)),valor);
      else if (nodo.tipo==='campo') {
        const n=numero(evaluar(nodo.indice));
        if (!Number.isInteger(n) || n<0 || n>10000) throw new Error('índice de campo fuera de rango');
        if (n===0) { linea=String(valor); dividir(); }
        else { while(campos.length<n) campos.push(''); campos[n-1]=String(valor); linea=campos.join(vars.OFS); vars.NF=campos.length; }
      } else throw new Error('destino de asignación no válido');
      return valor;
    }
    function formatear(valores) {
      let i=1;
      return String(valores[0] ?? '').replace(/%(-?\d+)?(?:\.(\d+))?([sdf%])/g,(m,ancho,precision,tipo)=>{
        if(tipo==='%') return '%';
        const valor=valores[i++];
        const texto=tipo==='s' ? String(valor ?? '') : tipo==='d' ? String(Math.trunc(numero(valor))) : numero(valor).toFixed(precision==null ? 6 : Math.min(20,Number(precision)));
        const n=Math.min(1000,Math.abs(Number(ancho)||0));
        if(Number(ancho)<0) return texto.padEnd(n);
        if(ancho?.startsWith('0') && tipo!=='s') return texto.startsWith('-') ? '-'+texto.slice(1).padStart(n-1,'0') : texto.padStart(n,'0');
        return texto.padStart(n);
      });
    }
    function evaluar(nodo,patron=false) {
      if (++pasos>100000) throw new Error('límite de operaciones de esta sesión alcanzado');
      switch(nodo.tipo) {
        case 'valor': return nodo.valor;
        case 'regex': return patron ? nodo.valor : Number(nodo.valor.test(linea));
        case 'variable': return vars[nodo.nombre] ?? '';
        case 'indice': return leerArray(nodo.nombre).get(String(evaluar(nodo.indice))) ?? '';
        case 'campo': { const n=numero(evaluar(nodo.indice)); return n===0 ? linea : campos[n-1] || ''; }
        case 'incremento': { const previo=numero(evaluar(nodo.destino)); asignar(nodo.destino,previo+nodo.delta); return previo; }
        case 'unario': { const v=evaluar(nodo.valor); return nodo.op==='!' ? Number(!verdad(v)) : nodo.op==='-' ? -numero(v) : numero(v); }
        case 'llamada': {
          if(nodo.nombre==='split') {
            if(nodo.args[1]?.tipo!=='variable') throw new Error('split necesita un nombre de array');
            const texto=String(evaluar(nodo.args[0]));
            const separador=nodo.args[2] ? evaluar(nodo.args[2],true) : vars.FS;
            const partes=texto==='' ? [] : separador===' ' ? texto.trim().split(/[ \t]+/) : separador==='' ? Array.from(texto) : texto.split(regex(separador));
            const array=leerArray(nodo.args[1].nombre);
            array.clear(); partes.forEach((valor,i)=>array.set(String(i+1),valor));
            return partes.length;
          }
          const valores=nodo.args.map((a,i)=>evaluar(a, (nodo.nombre==='match' && i===1) || (['sub','gsub'].includes(nodo.nombre) && i===0)));
          const [a,b,c]=valores;
          switch(nodo.nombre) {
            case 'sprintf': return formatear(valores);
            case 'index': return String(a).indexOf(String(b))+1;
            case 'length': return String(a ?? linea).length;
            case 'tolower': return String(a).toLowerCase();
            case 'toupper': return String(a).toUpperCase();
            case 'int': return Math.trunc(numero(a));
            case 'sqrt': return Math.sqrt(numero(a));
            case 'substr': return String(a).slice(Math.max(0,numero(b)-1),c==null ? undefined : Math.max(0,numero(b)-1)+numero(c));
            case 'match': { const m=regex(b).exec(String(a)); vars.RSTART=m ? m.index+1 : 0; vars.RLENGTH=m ? m[0].length : -1; return vars.RSTART; }
            case 'sub': case 'gsub': {
              const destino=nodo.args[2] || {tipo:'campo',indice:{tipo:'valor',valor:0}};
              let cuenta=0;
              const re=regex(a), original=String(c ?? linea);
              const nuevo=original.replace(new RegExp(re.source,nodo.nombre==='gsub' ? 'g' : ''),m=>{cuenta++; return String(b).replace(/&/g,m);});
              asignar(destino,nuevo); return cuenta;
            }
            default: throw new Error('función no soportada: ' + nodo.nombre);
          }
        }
        case 'binario': {
          const a=evaluar(nodo.izquierda),op=nodo.op;
          if (op==='&&') return Number(verdad(a) && verdad(evaluar(nodo.derecha)));
          if (op==='||') return Number(verdad(a) || verdad(evaluar(nodo.derecha)));
          const b=evaluar(nodo.derecha,op==='~'||op==='!~');
          if (op==='~'||op==='!~') return Number(regex(b).test(String(a)) === (op==='~'));
          if (op==='concat') return String(a)+String(b);
          if (op==='+') return numero(a)+numero(b);
          if (op==='-') return numero(a)-numero(b);
          if (op==='*') return numero(a)*numero(b);
          if (op==='/'||op==='%') { if (!numero(b)) throw new Error('división por cero'); return op==='/' ? numero(a)/numero(b) : numero(a)%numero(b); }
          const numericos=String(a).trim()!=='' && String(b).trim()!=='' && !isNaN(Number(a)) && !isNaN(Number(b));
          const x=numericos ? Number(a) : String(a), y=numericos ? Number(b) : String(b);
          return Number(op==='==' ? x===y : op==='!=' ? x!==y : op==='<' ? x<y : op==='>' ? x>y : op==='<=' ? x<=y : x>=y);
        }
        default: throw new Error('expresión no soportada');
      }
    }
    function accion(nodo) {
      if (control || !nodo) return;
      switch(nodo.tipo) {
        case 'bloque': for(const s of nodo.sentencias) accion(s); break;
        case 'if': accion(verdad(evaluar(nodo.condicion)) ? nodo.si : nodo.no); break;
        case 'for': for(const clave of leerArray(nodo.array).keys()) { vars[nodo.variable]=clave; accion(nodo.cuerpo); if(control) break; } break;
        case 'next': case 'exit': control=nodo.tipo; break;
        case 'asignacion': {
          const valor=evaluar(nodo.valor),antes=evaluar(nodo.destino);
          if(nodo.op==='/=' && !numero(valor)) throw new Error('división por cero');
          asignar(nodo.destino,nodo.op==='=' ? valor : nodo.op==='+=' ? numero(antes)+numero(valor) : nodo.op==='-=' ? numero(antes)-numero(valor) : nodo.op==='*=' ? numero(antes)*numero(valor) : numero(antes)/numero(valor)); break;
        }
        case 'expresion': evaluar(nodo.valor); break;
        case 'print': out+=(nodo.args.length ? nodo.args.map(a=>evaluar(a)).join(vars.OFS) : linea)+vars.ORS; break;
        case 'printf': out+=formatear(nodo.args.map(a=>evaluar(a))); break;
      }
    }
    function dividir() {
      const fs=String(vars.FS);
      campos=linea==='' ? [] : fs===' ' ? linea.trim().split(/[ \t]+/).filter(Boolean) : fs==='' ? Array.from(linea) : linea.split(regex(fs));
      vars.NF=campos.length;
    }
    const aplicar=fase=>{ for(const r of reglas) if(r.fase===fase && (!r.condicion || verdad(evaluar(r.condicion)))) accion(r.accion); };
    aplicar('BEGIN');
    if (control!=='exit') for(const fuente of fuentesFiltro(e,archivos,stdin)) {
      vars.FNR=0; vars.FILENAME=fuente.raw;
      for(const registro of lineasFiltro(fuente.texto)) {
        linea=registro.texto; vars.NR++; vars.FNR++; dividir(); control=''; aplicar('registro');
        if(control==='exit') break;
      }
      if(control==='exit') break;
    }
    control=''; aplicar('END');
    return out;
  }
  window.PorLibreAwk={ejecutar};
})();

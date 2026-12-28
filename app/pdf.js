/* Export PDF local : aucun document ni aucune donnée ne sont envoyés à un service externe. */
(function(root){
  'use strict';
  const navy=[18,57,101],ink=[23,43,62],light=[232,240,248],line=[207,219,230],muted=[82,103,123];
  const formatText=value=>String(value==null||value===''?'—':value)
    .replace(/[\u00a0\u202f]/g,' ').replace(/\r\n?/g,'\n').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'')
    .replace(/✓/g,'Oui').replace(/✕|✗/g,'Non').replace(/○/g,'Acquis');
  const date=value=>/^\d{4}-\d{2}-\d{2}$/.test(value||'')?value.split('-').reverse().join('/'):formatText(value);
  function cleanFilename(name){return String(name||'Mesples').replace(/[\\/:*?"<>|\u0000-\u001f]/g,'_').replace(/\s+/g,'_').slice(0,160).replace(/\.pdf$/i,'')+'.pdf';}
  class Writer{
    constructor(options){
      const PDF=root.jspdf?.jsPDF;
      if(!PDF)throw new Error('Le moteur PDF n’est pas chargé. Rouvrez l’application en ligne une fois.');
      this.title=options.title;this.subtitle=options.subtitle||'';this.logo=options.logo;
      this.doc=new PDF({orientation:options.orientation||'portrait',unit:'mm',format:options.format||'a4',compress:true,putOnlyUsedFonts:true});
      this.doc.setProperties({title:options.title,author:'Transports Mesples'});
      this.w=this.doc.internal.pageSize.getWidth();this.h=this.doc.internal.pageSize.getHeight();this.margin=12;this.width=this.w-2*this.margin;this.bottom=this.h-15;this.start=32;
      this.header();
    }
    font(size=10,bold=false,color=ink){this.doc.setFont('helvetica',bold?'bold':'normal');this.doc.setFontSize(size);this.doc.setTextColor(...color);}
    header(){
      const d=this.doc,x=this.margin;
      if(this.logo){try{d.addImage(this.logo,'JPEG',x,9,38,17,'mesples-logo','FAST');}catch{this.logo=null;}}
      if(!this.logo){this.font(12,true,navy);d.text('TRANSPORTS',x,15);d.text('MESPLES',x,21);}
      this.font(16,true,navy);
      const titleLines=d.splitTextToSize(formatText(this.title),this.width-48);
      titleLines.forEach((v,i)=>d.text(v,this.w-this.margin,15+i*6,{align:'right'}));
      this.font(9,false,muted);
      const sub=d.splitTextToSize(formatText(this.subtitle),this.width-48).slice(0,2);
      if(this.subtitle)sub.forEach((v,i)=>d.text(v,this.w-this.margin,17+titleLines.length*5+i*4,{align:'right'}));
      const rule=Math.max(29,20+titleLines.length*6+(this.subtitle?sub.length*4:0));
      d.setDrawColor(...navy);d.setLineWidth(.6);d.line(x,rule,this.w-x,rule);this.start=rule+4;this.y=this.start;
    }
    page(){this.doc.addPage();this.header();}
    ensure(height){if(this.y+height>this.bottom&&this.y>this.start+.5)this.page();}
    section(title){
      this.ensure(18);const d=this.doc;this.font(11,true,[255,255,255]);
      const rows=d.splitTextToSize(formatText(title),this.width-8),height=rows.length*4.8+3;
      this.ensure(height+9);d.setFillColor(...navy);d.rect(this.margin,this.y,this.width,height,'F');this.font(11,true,[255,255,255]);rows.forEach((v,i)=>d.text(v,this.margin+3,this.y+5+i*4.8));this.y+=height+2;
    }
    paragraph(value,{label='',size=10,bold=false,indent=0,gap=3}={}){
      if(label){this.ensure(12);this.font(10,true,navy);this.doc.text(formatText(label),this.margin+indent,this.y+3.6);this.y+=5;}
      this.font(size,bold);const lh=size*.35278*1.25,max=this.width-indent;
      const lines=this.doc.splitTextToSize(formatText(value),max);
      lines.forEach(v=>{this.ensure(lh+1);this.font(size,bold);this.doc.text(v,this.margin+indent,this.y+lh*.8);this.y+=lh;});
      this.y+=gap;
    }
    table(headers,rows,weights,{font=9.5}={}){
      const d=this.doc, widths=weights.map(v=>v/weights.reduce((a,b)=>a+b,0)*this.width);
      const lh=font*.35278*1.20,pad=1.6;
      const wrap=(value,i,bold=false)=>{this.font(font,bold);return d.splitTextToSize(formatText(value),Math.max(1,widths[i]-pad*2));};
      const headerLines=headers?headers.map((v,i)=>wrap(v,i,true)):null;
      const headerHeight=headerLines?Math.max(...headerLines.map(a=>a.length))*lh+pad*2:0;
      const draw=(sets,header=false,alternate=false)=>{
        const h=Math.max(1,...sets.map(v=>v.length))*lh+pad*2;
        let x=this.margin;
        sets.forEach((lines,i)=>{
          d.setLineWidth(.18);d.setDrawColor(...line);d.setFillColor(...(header?light:alternate?[247,250,252]:[255,255,255]));d.rect(x,this.y,widths[i],h,'FD');
          this.font(font,header,header?navy:ink);
          lines.forEach((l,j)=>d.text(l,x+pad,this.y+pad+lh*.81+j*lh));x+=widths[i];
        });
        this.y+=h;
      };
      const next=()=>{this.page();if(headerLines)draw(headerLines,true);};
      if(headerLines){this.ensure(headerHeight+lh+pad*2);draw(headerLines,true);}
      for(let j=0;j<rows.length;j++){
        const cells=widths.map((_,i)=>wrap(rows[j][i],i)),total=Math.max(...cells.map(a=>a.length));
        let offset=0;
        while(offset<total){
          let available=Math.floor((this.bottom-this.y-pad*2)/lh);
          // Keep normal rows intact rather than cutting across pages.
          const pageCapacity=Math.floor((this.bottom-this.start-headerHeight-pad*2)/lh);
          if(available<1||(offset===0&&total<=pageCapacity&&total>available)){next();available=Math.floor((this.bottom-this.y-pad*2)/lh);}
          if(available<1)throw new Error('Tableau trop grand pour la page PDF');
          const count=Math.min(total-offset,available);
          draw(cells.map(cell=>cell.slice(offset,offset+count)),false,j%2===1);offset+=count;
          if(offset<total)next();
        }
      }
      this.y+=3;
    }
    pairs(entries,{font=9.5,columns=2}={}){
      const rows=[];
      if(columns===1){entries.forEach(p=>rows.push(p));this.table(null,rows,[.38,.62],{font});return;}
      for(let i=0;i<entries.length;i+=2){const a=entries[i],b=entries[i+1]||['',''];rows.push([a[0],a[1],b[0],b[1]]);}
      this.table(null,rows,[.21,.29,.21,.29],{font});
    }
    imageRow(items,{height=38,columns=2,emptyText='Non signée'}={}){
      const gap=4,col=(this.width-gap*(columns-1))/columns;
      for(let i=0;i<items.length;i+=columns){
        const part=items.slice(i,i+columns),titleHeight=part.map(p=>{this.font(9,true);return this.doc.splitTextToSize(formatText(p.label),col-4).length*4;});
        const labelMax=Math.max(...titleHeight,4),blockH=labelMax+height+6;
        this.ensure(blockH);
        part.forEach((p,j)=>{
          const x=this.margin+j*(col+gap),y=this.y;
          this.font(9,true,navy);this.doc.splitTextToSize(formatText(p.label),col-4).forEach((l,n)=>this.doc.text(l,x+2,y+3.5+n*4));
          this.doc.setDrawColor(...line);this.doc.setLineWidth(.2);this.doc.rect(x,y+labelMax+1,col,height,'S');
          if(p.data){
            const props=this.doc.getImageProperties(p.data);
            const scale=Math.min((col-4)/props.width,(height-4)/props.height);
            const w=props.width*scale,h=props.height*scale;
            this.doc.addImage(p.data,props.fileType||'PNG',x+(col-w)/2,y+labelMax+1+(height-h)/2,w,h,undefined,'FAST');
          }else{this.font(9,false,muted);this.doc.text(emptyText,x+col/2,y+labelMax+1+height/2,{align:'center'});}
        });
        this.y+=blockH;
      }
    }
    finish(){
      const d=this.doc,total=d.getNumberOfPages();
      for(let n=1;n<=total;n++){d.setPage(n);d.setDrawColor(...line);d.line(this.margin,this.h-11,this.w-this.margin,this.h-11);this.font(8,false,muted);d.text('Transports Mesples · '+formatText(this.title),this.margin,this.h-6);d.text(n+' / '+total,this.w-this.margin,this.h-6,{align:'right'});}
      return d.output('blob');
    }
  }
  async function loadLogo(){
    try{const response=await fetch('./logo.jpg');if(!response.ok)throw Error('Logo');return new Uint8Array(await response.arrayBuffer());}catch{return null;}
  }
  let activeUrl=null;
  function showFile(blob,filename){
    if(activeUrl)URL.revokeObjectURL(activeUrl);
    const previous=document.getElementById('mp-pdf-modal');if(previous)previous.remove();
    activeUrl=URL.createObjectURL(blob);
    const backdrop=document.createElement('div');backdrop.className='mp-pdf-backdrop';backdrop.id='mp-pdf-modal';
    const panel=document.createElement('section');panel.className='mp-pdf-dialog';panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');panel.setAttribute('aria-label','PDF prêt');
    const heading=document.createElement('h2');heading.textContent='Votre PDF est prêt';
    const desc=document.createElement('p');desc.textContent=filename;
    const hint=document.createElement('p');hint.textContent='Sur iPad, utilisez le partage pour enregistrer le document dans Fichiers.';
    const status=document.createElement('p');status.setAttribute('role','status');status.className='mp-pdf-message';
    const actions=document.createElement('div');actions.className='mp-pdf-actions';
    let file=null;try{file=new File([blob],filename,{type:'application/pdf'});}catch{}
    let canShare=false;try{canShare=Boolean(file&&navigator.share&&(!navigator.canShare||navigator.canShare({files:[file]})));}catch{}
    if(canShare){const share=document.createElement('button');share.type='button';share.className='mp-pdf-primary';share.textContent='Partager / Enregistrer';
      share.addEventListener('click',async()=>{try{await navigator.share({files:[file],title:filename});}catch(e){if(e.name!=='AbortError')status.textContent='Le partage a échoué. Utilisez Télécharger ou Ouvrir le PDF.';}});actions.append(share);}
    const download=document.createElement('a');download.href=activeUrl;download.download=filename;download.textContent='Télécharger le PDF';download.className=canShare?'mp-pdf-secondary':'mp-pdf-primary';actions.append(download);
    const preview=document.createElement('a');preview.href=activeUrl;preview.target='_blank';preview.rel='noopener';preview.textContent='Ouvrir le PDF';preview.className='mp-pdf-secondary';actions.append(preview);
    const close=document.createElement('button');close.type='button';close.className='mp-pdf-secondary';close.textContent='Fermer';close.addEventListener('click',()=>{backdrop.remove();});actions.append(close);
    panel.append(heading,desc,hint,status,actions);backdrop.append(panel);document.body.append(backdrop);actions.firstElementChild?.focus();
    // Keep the object URL valid for Safari until another export (or the page closes).
  }
  async function exportFile(options,build,button){
    const original=button?.textContent;if(button){button.disabled=true;button.textContent='Création du PDF…';}
    try{
      const logo=await loadLogo();
      const writer=new Writer({...options,logo});await build(writer);
      const blob=writer.finish();if(!blob.size)throw new Error('PDF vide');showFile(blob,cleanFilename(options.filename));
    }catch(error){console.error('Export PDF',error);alert('Impossible de créer le PDF : '+error.message);}
    finally{if(button){button.disabled=false;button.textContent=original;}}
  }
  const api={Writer,date,formatText,cleanFilename,exportFile};
  root.MesplesPDF=api;if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof globalThis==='object'?globalThis:window);

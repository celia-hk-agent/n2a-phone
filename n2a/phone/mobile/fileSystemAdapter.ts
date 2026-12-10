/** N2A virtual files are a projection of the service, never a second IndexedDB. */
import * as original from '../../os/FileSystemService';
import type {FSNode} from '../../os/types';
import {useBridge,call,reportUnsupported} from './bridge';
import {strings as s} from '../../shared/res/phoneStrings';
export * from '../../os/FileSystemService';

type RunNode=FSNode & {content?:string;uri?:string;favorite?:boolean};
const nodes=():RunNode[]|undefined=>useBridge.getState().state?.phoneApps?.file_manager?.nodes;
const parent=(path:string)=>path.slice(0,path.lastIndexOf('/'));
const asNode=(node:RunNode):FSNode=>({...node,storage:'memory',createdAt:node.createdAt??0,modifiedAt:node.modifiedAt??0});
export const initFileSystem:typeof original.initFileSystem=async()=>{if(!nodes())await original.initFileSystem();};
export const listDirectory:typeof original.listDirectory=path=>nodes()?.filter(n=>parent(n.path)===path).map(asNode)??original.listDirectory(path);
export const getNode:typeof original.getNode=path=>{const values=nodes();return values?values.find(n=>n.path===path)?asNode(values.find(n=>n.path===path)!):null:original.getNode(path);};
export const exists:typeof original.exists=path=>!!getNode(path);
export const getFileUri:typeof original.getFileUri=path=>{
  const values=nodes();if(!values)return original.getFileUri(path);
  const node=values.find(n=>n.path===path);if(!node||node.type!=='file')return null;
  if(node.content!==undefined)return 'data:text/plain;charset=utf-8,'+encodeURIComponent(node.content);
  return node.uri??null;
};
export const getFileUriAsync:typeof original.getFileUriAsync=async path=>getFileUri(path);
export const readFile:typeof original.readFile=async path=>{
  if(!nodes())return original.readFile(path);
  const node=nodes()?.find(n=>n.path===path);
  return node?.content!==undefined?new Blob([node.content],{type:'text/plain'}):null;
};
export const getMediaFiles:typeof original.getMediaFiles=type=>nodes()?.filter(n=>n.type==='file'&&(type?n.mimeType?.startsWith(type+'/'):/^(image|video|audio)\//.test(n.mimeType??''))).map(asNode)??original.getMediaFiles(type);
export const getFilesByPath:typeof original.getFilesByPath=pattern=>nodes()?.filter(n=>n.path.startsWith(pattern)).map(asNode)??original.getFilesByPath(pattern);
export const searchFiles:typeof original.searchFiles=(query,options)=>nodes()?.filter(n=>n.name.toLowerCase().includes(query.toLowerCase())&&(!options?.type||n.type===options.type)&&(!options?.mimeType||n.mimeType?.startsWith(options.mimeType))&&(!options?.path||n.path.startsWith(options.path))).map(asNode)??original.searchFiles(query,options);
export const snapshotFileSystem:typeof original.snapshotFileSystem=()=>nodes()?{nodes:nodes()!.map(asNode)}:original.snapshotFileSystem();
export const createDirectory:typeof original.createDirectory=async path=>{await call('file_manager.files.mkdir',{path});return getNode(path)!;};
export const writeFile:typeof original.writeFile=async(path,content)=>{
  if(typeof content!=='string'){reportUnsupported();throw new Error(s.phoneUnsupported);}
  await call('file_manager.files.write',{path,content,overwrite:exists(path)});return getNode(path)!;
};
export const deleteNode:typeof original.deleteNode=async path=>{await call('file_manager.files.delete',{path});return true;};
export const moveNode:typeof original.moveNode=async(path,destination)=>{await call('file_manager.files.move',{path,destination});return getNode(destination);};
export const copyFile:typeof original.copyFile=async(path,destination)=>{await call('file_manager.files.copy',{path,destination});return getNode(destination);};
export const setMetadata:typeof original.setMetadata=async()=>{reportUnsupported();throw new Error(s.phoneUnsupported);};
export const clearFileSystemDB:typeof original.clearFileSystemDB=async()=>{if(!nodes())await original.clearFileSystemDB();};
export const destroyFileSystemDB:typeof original.destroyFileSystemDB=async()=>{if(!nodes())await original.destroyFileSystemDB();};
export const refreshFileSystem:typeof original.refreshFileSystem=async()=>{if(!nodes())await original.refreshFileSystem();};
export const resetFileSystem:typeof original.resetFileSystem=async()=>{if(!nodes())await original.resetFileSystem();};

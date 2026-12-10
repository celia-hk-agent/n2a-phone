import {describe,it,expect} from 'vitest';
import {projectAppState} from '../phone/mobile/appProjection';

describe('authoritative phone App projection',()=>{
  it('keeps UI navigation and methods while updating business records',()=>{
    const save=()=>{};
    const current={notes:[],folders:[],selectedFolderId:'work',addNote:save};
    const data={notes:[{id:'n',title:'Saved'}],folders:[{id:'all'},{id:'work'}],selectedFolderId:'all',addNote:'injected'};
    const projected=projectAppState('notes',data,current);
    expect(projected.notes).toEqual(data.notes);
    expect(projected).not.toHaveProperty('addNote');
    expect(projected).not.toHaveProperty('selectedFolderId');
    expect(current.addNote).toBe(save);
  });
  it('repairs a deleted navigation target and ignores unrelated/internal fields',()=>{
    const projected=projectAppState('notes',{notes:[],folders:[{id:'all'}],_deleted:{notes:['x']},secret:'value'},
      {notes:[],folders:[],selectedFolderId:'deleted'});
    expect(projected.selectedFolderId).toBe('all');
    expect(projected).not.toHaveProperty('_deleted');
    expect(projected).not.toHaveProperty('secret');
  });
  it('preserves social tombstones and complete playback/meeting structures',()=>{
    const posts={gone:null,new:{id:'new',content:'Hello'}};
    expect(projectAppState('x',{posts},{posts:{},updateSettings:()=>{}}).posts).toEqual(posts);
    const meeting={meetingId:'123',settings:{isMuted:true,isVideoOn:false},participants:[]};
    expect(projectAppState('tencent_meeting',{activeMeeting:meeting},{activeMeeting:null}).activeMeeting).toEqual(meeting);
  });
});

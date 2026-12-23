import { ACADEMIC_TITLES } from "./constants";

export type ImportProfessor = {
    tsuId: number;
    firstName: string;
    lastName: string;
    email: string;
    emailGuessed: boolean;
    title: string;
    faculty: string;
    department: string;
    originalName: string;
    courses: string[];
}

export function getMissing(p:ImportProfessor): string[]{
    const missing : string[] = [];
    if(!p.firstName) missing.push("first_name");
    if (!p.lastName) missing.push("last name");
    if (!p.email) missing.push("email");
    else if(p.emailGuessed) missing.push("email is as guess");
    
    if(!ACADEMIC_TITLES.includes(p.title)){missing.push("title");}
    if(!p.faculty) missing.push("faculty");
    if(!p.department) missing.push("department");
    if(!p.courses?.length) missing.push("courses");
    return missing;
}
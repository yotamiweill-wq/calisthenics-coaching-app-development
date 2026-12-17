begin;
select pg_advisory_xact_lock(884211);
lock table public.daily_challenges, public.daily_challenge_schedule, public.daily_challenge_sessions, public.daily_challenge_completions in share row exclusive mode;

create temporary table pool(title text primary key, family text, mode text, target int, cap int, seconds int, cue text, easier text) on commit drop;
insert into pool values
('שכיבות שמיכה רגילות','push','reps',15,25,30,'שמרו על קו ישר והורידו את החזה בין הידיים.','בצעו עם ידיים על משטח גבוה ויציב.'),
('שכיבות שמיכה רחבות','push','reps',15,25,30,'הניחו ידיים מעט מעבר לרוחב הכתפיים ורדו בשליטה.','הגביהו את הידיים וצמצמו מעט את המרווח.'),
('שכיבות שמיכה צרות (מרפקים צמודים)','push','reps',12,22,25,'קרבו את המרפקים לצלעות לאורך התנועה.','בצעו בשיפוע עם הידיים על משטח יציב.'),
('שכיבות שמיכה יהלום','push','reps',10,18,25,'קרבו את הידיים מתחת לחזה ודחפו בלי להרחיק מרפקים.','הרחיקו מעט את הידיים והניחו אותן על משטח גבוה.'),
('שכיבות שמיכה בשיפוע חיובי (ידיים גבוהות)','push','reps',18,30,36,'הניחו ידיים על משטח יציב וקרבו אליו את החזה.','בחרו משטח גבוה יותר או קיר.'),
('שכיבות שמיכה בשיפוע שלילי (רגליים גבוהות)','push','reps',10,20,25,'הניחו רגליים על הגבהה יציבה ושמרו על אגן מיושר.','הורידו את הרגליים לרצפה.'),
('פייק פושאפס (Pike Push-ups)','push','reps',8,14,24,'הרימו אגן וקרבו את הראש לרצפה לפני כפות הידיים בשליטה.','הניחו ידיים על משטח גבוה והקטינו את טווח הירידה.'),
('שכיבות שמיכה איטיות (3 שנ׳ ירידה)','push','reps',10,16,40,'ספרו שלוש שניות בירידה ועלו בשליטה.','שמרו על הקצב עם ידיים מוגבהות.'),
('שכיבות שמיכה עם עצירה למטה (2 שנ׳)','push','reps',10,16,40,'עצרו לשתי שניות מעל הרצפה בלי לשקוע בכתפיים.','בצעו את העצירה בשיפוע חיובי.'),
('עצירה ב-90° בשכיבת שמיכה','push','seconds',25,50,25,'החזיקו בכיפוף מרפקים קרוב לזווית ישרה ונשמו ברצף.','הניחו ידיים על משטח גבוה והחזיקו לזמן קצר.'),
('שכיבות שמיכה Hand-Release (ניתוק כפות ידיים למטה)','push','reps',12,20,36,'רדו עד שהחזה נח, נתקו כפות ידיים לרגע והחזירו אותן לפני הדחיפה.','בצעו עם ברכיים נתמכות על הרצפה.'),
('סקאפולה פושאפס (Scapula Push-ups)','push','reps',15,25,30,'בידיים ישרות קרבו והרחיקו את השכמות בלי לכופף מרפקים.','בצעו בעמידה מול קיר.'),
('שכיבות שמיכה ארצ׳ר (Archer Push-ups, סה״כ לשני הצדדים)','push','reps',8,16,24,'העבירו משקל מצד לצד, כופפו את המרפק בצד העמוס וספרו כל צד כחזרה.','הגביהו ידיים והעבירו פחות משקל לצד אחד.'),
('מתח רגיל (Pull-ups)','pull','reps',5,10,20,'באחיזה עילית משכו עד שהסנטר עובר את המוט ורדו בשליטה.','היעזרו בתמיכת רגליים מתחת למוט נמוך.'),
('מתח הפוך (Chin-ups)','pull','reps',6,12,24,'באחיזה תחתית משכו את החזה לכיוון המוט בלי תנופה.','הפחיתו עומס בתמיכת כפות הרגליים.'),
('מתח רחב','pull','reps',4,8,20,'אחזו מעט מעבר לרוחב הכתפיים ומשכו בטווח נוח.','השתמשו באחיזה נוחה יותר ובתמיכת רגליים.'),
('מתח צר','pull','reps',5,10,20,'אחזו במרווח צר ונוח ומשכו בלי להניף את הגוף.','בצעו עם תמיכת רגליים על משטח יציב.'),
('מתח נייטרלי','pull','reps',5,10,20,'אחזו בידיות מקבילות כשכפות הידיים פונות זו לזו.','הישארו עם תמיכה קלה של הרגליים.'),
('מתח שלילי איטי (ירידה 4 שנ׳)','pull','reps',4,8,20,'התחילו עם סנטר מעל המוט בעזרת הגבהה ורדו במשך ארבע שניות.','השאירו רגל על ההגבהה לאורך הירידה.'),
('החזקת סנטר מעל המתח (Chin-over-bar Hold)','pull','seconds',15,35,15,'היכנסו בעזרת הגבהה והחזיקו מעל המוט בלי למתוח את הצוואר.','הפחיתו משקל עם תמיכת רגליים.'),
('החזקת מתח ב-90°','pull','seconds',20,40,20,'החזיקו מרפקים כפופים בזווית ישרה ללא תנופה.','החזיקו עם רגליים נתמכות.'),
('משיכות שכמה במתח (Scapula Pulls)','pull','reps',10,16,25,'בתלייה ובמרפקים ישרים הורידו שכמות והרפו בשליטה.','השאירו את כפות הרגליים במגע עם הקרקע.'),
('תלייה פסיבית על מתח (Dead Hang)','pull','seconds',30,60,30,'אחזו היטב ותלו בנוחות בלי תנופה; רדו לפני שהאחיזה נחלשת.','תלו עם חלק מהמשקל על הרגליים.'),
('תלייה אקטיבית על מתח (Active Hang)','pull','seconds',25,50,25,'בתלייה הורידו מעט את השכמות והחזיקו במרפקים ישרים.','החזיקו בתמיכת רגליים ולמשך זמן קצר יותר.'),
('חתירה אוסטרלית רגילה','pull','reps',12,20,30,'מתחת למוט יציב משכו את החזה אליו בגוף ישר.','בחרו מוט גבוה יותר כדי לעמוד זקוף יותר.'),
('חתירה אוסטרלית רחבה','pull','reps',10,18,25,'באחיזה רחבה ונוחה משכו את החזה לכיוון המוט.','העלו את גובה המוט והקטינו את שיפוע הגוף.'),
('חתירה אוסטרלית הפוכה','pull','reps',12,20,30,'אחזו מלמטה וקרבו את החזה למוט בלי לשבור את קו הגוף.','בצעו בזווית זקופה יותר.'),
('חתירה אוסטרלית עם עצירה למעלה (2 שנ׳)','pull','reps',8,15,32,'קרבו חזה למוט והמתינו שתי שניות לפני הירידה.','בחרו זווית זקופה ושמרו על העצירה.'),
('מקבילים רגילים (Dips)','dips','reps',8,15,24,'רדו בין המוטות בטווח נוח ודחפו חזרה לתמיכה.','השתמשו במקבילים נמוכים עם רגליים נתמכות.'),
('מקבילים על ספסל / כיסא','dips','reps',12,22,30,'הישענו על משטח מקובע, שמרו אגן קרוב ורדו מעט בלי כאב בכתף.','קרבו את כפות הרגליים וקצרו את הירידה.'),
('מקבילים איטיים (3 שנ׳ ירידה)','dips','reps',6,12,24,'רדו במשך שלוש שניות ודחפו בחזרה בלי תנופה.','בצעו בתמיכת רגליים באותו קצב.'),
('מקבילים עם עצירה למטה (2 שנ׳)','dips','reps',6,12,24,'עצרו לשתי שניות בעומק נוח לפני העלייה.','הקטינו את העומק והיעזרו בתמיכת הרגליים.'),
('החזקת תמיכה למעלה במקבילים (Support Hold)','dips','seconds',30,60,30,'דחפו את המוטות מטה והחזיקו גבוה במרפקים ישרים.','השאירו בהונות על הרצפה לתמיכה.'),
('החזקת מקבילים ב-90°','dips','seconds',20,40,20,'החזיקו בין המוטות במרפקים כפופים ובכתפיים יציבות.','הורידו עומס עם רגליים נתמכות.'),
('פשיטת יד אחורית על משטח/קיר (Bodyweight Tricep Extension)','dips','reps',10,18,25,'כופפו מרפקים לכיוון המשטח וישרו אותם תוך שמירה על גוף ישר.','בצעו מול קיר בעמידה קרובה יותר.'),
('Hollow Hold (החזקת סירה)','core','seconds',35,75,35,'הצמידו גב תחתון לרצפה והרימו מעט את השכמות.','כופפו ברכיים והחזיקו ידיים לצד הגוף.'),
('Hollow Rocks (נדנודי סירה)','core','reps',15,30,30,'התנדנדו קלות כיחידה אחת בלי לשנות את צורת הגב.','כופפו ברכיים והקטינו את הנדנוד.'),
('Arch / Superman Hold','core','seconds',35,75,35,'בשכיבה על הבטן הרימו מעט חזה וגפיים תוך מבט מטה.','החזיקו ידיים לצד הגוף והשאירו רגליים נתמכות.'),
('פלאנק רגיל על אמות','core','seconds',45,90,45,'הניחו מרפקים מתחת לכתפיים והחזיקו גוף ישר.','הניחו ברכיים על הרצפה.'),
('פלאנק גבוה (ידיים ישרות)','core','seconds',45,90,45,'הניחו כפות ידיים מתחת לכתפיים ודחפו את הרצפה.','הגביהו את הידיים על משטח יציב.'),
('פלאנק צידי רגיל (זמן כולל לשני הצדדים)','core','seconds',40,80,40,'הישענו על אמה והרימו אגן; חלקו את הזמן שווה בין הצדדים.','כופפו ברכיים והשאירו את הברך התחתונה נתמכת.'),
('Body Saw בפלאנק (תנועה קדימה-אחורה)','core','reps',10,20,25,'על האמות הזיזו את הגוף מעט קדימה ואחורה בלי לשקוע במותן.','הקטינו את טווח התנועה.'),
('נגיעות כתף בפלאנק (Shoulder Taps, סה״כ)','core','reps',16,30,32,'געו בכתף הנגדית לסירוגין בלי לסובב אגן; ספרו כל נגיעה.','הגביהו ידיים או תמכו את הברכיים.'),
('L-sit טאק (על מקבילים או רצפה)','core','seconds',20,45,20,'דחפו מטה בידיים ישרות והחזיקו ברכיים אסופות.','השאירו כף רגל אחת נתמכת והחליפו באמצע.'),
('הרמות ברכיים בתלייה (Hanging Knee Raises)','core','reps',10,20,30,'בתלייה יציבה אספו ברכיים לכיוון החזה והורידו בלי להתנדנד.','הקטינו את גובה ההרמה ומספר החזרות.'),
('הרמות ברכיים בתמיכה על מקבילים','core','reps',10,20,30,'החזיקו תמיכה יציבה ואספו ברכיים בלי לשקוע בכתפיים.','הרימו ברך אחת בכל פעם בטווח קטן.'),
('Dead Bug (דד-באג מבוקר, סה״כ)','core','reps',14,24,35,'על הגב הרחיקו יד ורגל נגדית לסירוגין בלי להקשית את המותן.','קצרו את טווח ההושטה ושמרו ברך כפופה.'),
('Planche Lean (הטיית פלאנץ׳)','prep','seconds',25,50,25,'בידיים ישרות דחפו את הרצפה והטו כתפיים מעט קדימה.','השאירו ברכיים על הרצפה והטו פחות.'),
('החזקת Pike בידיים ישרות','prep','seconds',30,60,30,'הרימו אגן ודחפו דרך כפות הידיים תוך שמירה על זרועות ישרות.','הניחו את הידיים על משטח גבוה ויציב.'),
('החזקת עמידת ידיים עם גב/בטן לקיר','prep','seconds',25,60,25,'היכנסו רק עם שליטה בכניסה וביציאה; דחפו מהרצפה ונשמו.','בצעו החזקת Pike עם כפות רגליים על הרצפה.'),
('Wall Slides (החלקות שכמה וכתפיים על קיר)','prep','reps',12,20,30,'החליקו אמות במעלה הקיר ובחזרה בלי להקשית את הגב.','החליקו בטווח קטן ונוח.'),
('החזקת Y-T-W בשכיבה על הבטן','prep','seconds',30,60,30,'בשכיבה על הבטן חלקו את הזמן בין שלוש תנוחות הידיים ושמרו מבט מטה.','בצעו החזקות קצרות יותר והרימו ידיים מעט בלבד.');

alter table public.daily_challenges drop constraint daily_challenges_category_check;
update public.daily_challenges set is_active=false where is_active and title_he not in(select title from pool);
insert into public.daily_challenges(title_he,category,input_mode,target_for_15_pts,safety_cap,min_duration_seconds,description_he,easy_alternative_he)
select title,family,mode,target,cap,seconds,cue,easier from pool
on conflict(title_he) do update set category=excluded.category,input_mode=excluded.input_mode,target_for_15_pts=excluded.target_for_15_pts,safety_cap=excluded.safety_cap,min_duration_seconds=excluded.min_duration_seconds,description_he=excluded.description_he,easy_alternative_he=excluded.easy_alternative_he,equipment_he=null,is_active=true;
alter table public.daily_challenges add constraint daily_challenges_category_check check(not is_active or category in ('push','pull','dips','core','prep'));

-- The locked catalog cannot be extended or reactivated through the old coach RPC.
create function activation_private.fixed_pool() returns trigger language plpgsql set search_path='' as $$begin raise exception 'מאגר 52 התרגילים קבוע'; end$$;
revoke all on function activation_private.fixed_pool() from public,anon,authenticated;

-- An inactive task is still playable on a day grandfathered by a completion.
alter policy challenge_active_tasks on public.daily_challenges using(public.challenge_member() and (is_active or public.is_coach() or exists(select from public.daily_challenge_schedule s where s.challenge_id=daily_challenges.id and s.challenge_date=(now() at time zone 'Asia/Jerusalem')::date)));

-- Materialize each complete cycle, so every coach swap exchanges two slots.
create or replace function activation_private.assign(d date) returns public.daily_challenge_schedule language plpgsql set search_path='' as $$
declare s public.daily_challenge_schedule; t public.daily_challenges; day date; prev text; cy int; start_day date; i int;
begin
 perform pg_advisory_xact_lock(884211);
 select * into s from public.daily_challenge_schedule where challenge_date=d;
 if found then return s; end if;
 select game_start_date into strict start_day from public.challenge_game_settings;
 if d<start_day then raise exception 'האתגר עוד לא התחיל'; end if;
 select greatest(d,coalesce(max(challenge_date)+1,d)),coalesce(max(cycle_number),0)+1 into day,cy from public.daily_challenge_schedule;
 if day<>d then raise exception 'חסר שיבוץ בתוך סבב'; end if;
 select c.category into prev from public.daily_challenge_schedule a join public.daily_challenges c on c.id=a.challenge_id where a.challenge_date=day-1;
 for i in 1..52 loop
  select q.* into strict t from public.daily_challenges q where q.is_active and not exists(select from public.daily_challenge_schedule a where a.cycle_number=cy and a.challenge_id=q.id)
  order by (q.category is distinct from prev) desc,count(*) over(partition by q.category) desc,md5(q.title_he||cy::text),q.title_he limit 1;
  if t.category=prev then raise exception 'קטגוריות סמוכות זהות'; end if;
  insert into public.daily_challenge_schedule(challenge_date,challenge_id,effective_target_for_15,cycle_number) values(day,t.id,least(t.safety_cap,t.target_for_15_pts+greatest(0,day-greatest(start_day,(t.created_at at time zone 'Asia/Jerusalem')::date))/t.progression_interval_days*t.progression_step),cy);
  day:=day+1; prev:=t.category;
 end loop;
 select * into strict s from public.daily_challenge_schedule where challenge_date=d; return s;
end$$;

do $$declare first_day date; last_day date; day date; n bigint; begin
 select greatest(game_start_date,activation_private.today()+case when exists(select from public.daily_challenge_completions where challenge_date=activation_private.today()) then 1 else 0 end) into strict first_day from public.challenge_game_settings;
 select greatest(first_day+6,max(challenge_date)) into last_day from public.daily_challenge_schedule;
 select count(*) into n from public.daily_challenge_completions;
 if exists(select from public.daily_challenge_completions where challenge_date>=first_day) then raise exception 'Upcoming schedule has completions'; end if;
 delete from public.daily_challenge_sessions where challenge_date>=first_day;
 delete from public.daily_challenge_schedule where challenge_date>=first_day;
 delete from public.daily_challenges c where not is_active and not exists(select from public.daily_challenge_schedule s where s.challenge_id=c.id) and not exists(select from public.daily_challenge_completions h where h.challenge_id=c.id);
 day:=first_day; while day<=last_day loop perform activation_private.assign(day); day:=day+52; end loop;
 if (select count(*) from public.daily_challenge_completions)<>n or (select count(*) from public.daily_challenges where is_active)<>52 or (select count(*) from public.daily_challenge_schedule s join public.daily_challenges c on c.id=s.challenge_id join pool p on p.title=c.title_he where c.is_active and s.challenge_date between first_day and first_day+6)<>7 then raise exception 'Catalog migration verification failed'; end if;
end$$;
create trigger activation_fixed_pool before insert or update or delete on public.daily_challenges for each row execute function activation_private.fixed_pool();
commit;

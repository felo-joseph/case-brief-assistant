// The home page shows five of each: `top`, or the first five.
// The first six are U.S. Supreme Court cases. The rest are mostly state courts, where those subjects are decided.
export const COLLECTIONS: { title: string; ids: string[]; top?: string[] }[] = [
  { title: 'Free speech', ids: ['us-249-47', 'us-319-624', 'us-376-254', 'us-393-503', 'us-395-444', 'us-491-397', 'us-558-310', 'us-594-180'], top: ['us-319-624', 'us-376-254', 'us-393-503', 'us-395-444', 'us-558-310'] },
  { title: 'Equal protection', ids: ['us-163-537', 'us-347-483', 'us-388-1', 'us-438-265', 'us-517-620', 'us-518-515', 'us-600-181'], top: ['us-163-537', 'us-347-483', 'us-388-1', 'us-518-515', 'us-600-181'] },
  { title: 'Privacy and liberty', ids: ['us-198-45', 'us-381-479', 'us-410-113', 'us-505-833', 'us-539-558', 'us-576-644', 'us-597-215'], top: ['us-381-479', 'us-410-113', 'us-539-558', 'us-576-644', 'us-597-215'] },
  { title: 'Police and trials', ids: ['us-367-643', 'us-372-335', 'us-384-436', 'us-389-347', 'us-392-1', 'us-466-668', 'us-573-373', 'us-585-296'] },
  { title: 'Who has the power', ids: ['us-5-137', 'us-17-316', 'us-317-111', 'us-343-579', 'us-418-683', 'us-514-549', 'us-603-369', 'us-603-593'] },
  { title: 'Civil procedure', ids: ['us-95-714', 'us-304-64', 'us-326-310', 'us-339-306', 'us-444-286', 'us-550-544', 'us-556-662', 'us-571-117'], top: ['us-95-714', 'us-304-64', 'us-326-310', 'us-550-544', 'us-556-662'] },
  { title: 'Contracts', ids: ['ny-124-538', 'nh-84-114', 'ny-222-88', 'va-196-493', 'minn-251-188', 'f2d-350-445', 'f2d-35-301', 'f-supp-2d-88-116'] },
  { title: 'Torts', ids: ['ny-248-339', 'ny-217-382', 'cal-2d-33-80', 'f2d-159-169', 'cal-3d-17-425', 'cal-2d-59-57', 'wash-2d-46-197', 'wis-80-523'] },
  { title: 'Property', ids: ['cai-3-175', 'f-8-159', 'nj-58-297', 'f2d-428-1071', 'ny-2d-26-219', 'cal-3d-51-120', 'wis-2d-209-605', 'ny-115-506'] },
  { title: 'Criminal law', ids: ['f2d-532-697', 'ny-2d-68-96', 'nw2d-183-657', 'ny-246-334', 'pa-354-180', 'nj-97-178', 'nc-324-253', 'mass-474-624'] },
  { title: 'Business and tech', ids: ['a2d-488-858', 'ny-249-458', 'mich-204-459', 'f3d-253-34', 'f3d-239-1004', 'f3d-804-202', 'f3d-86-1447', 'f3d-129-327'] },
  { title: 'Rights in other courts', ids: ['cal-2d-32-711', 'f2d-161-774', 'mass-440-309', 'nj-70-10', 'cal-3d-5-584', 'f3d-853-339', 'f3d-631-266', 'f3d-527-41'] },
];
